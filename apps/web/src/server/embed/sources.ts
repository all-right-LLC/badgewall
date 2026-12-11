import { edgeCache } from "./cache";
import type { ShieldConfig } from "@/lib/model";
import type { Env } from "../env";

/** shields 動態來源：GitHub、npm、自訂 JSON 端點。結果在 Cache API 快取，避免打爆對方的 API 額度。 */

export type ShieldData = { label: string; message: string; color: string; ttl: number };

const UA = "Badgewall (+https://badgewall.dev)";

function compact(n: number) {
	if (n < 1000) return String(n);
	const units = ["k", "M", "B"];
	let v = n;
	let i = -1;
	while (v >= 1000 && i < units.length - 1) {
		v /= 1000;
		i++;
	}
	return `${v >= 100 ? Math.round(v) : Number(v.toFixed(1))}${units[i]}`;
}

async function cachedJson<T>(url: string, init: RequestInit, ttl: number, ctx?: ExecutionContext): Promise<T> {
	const cache = edgeCache();
	const key = new Request(`https://badgewall-cache.internal/${encodeURIComponent(url)}`);
	if (cache) {
		const hit = await cache.match(key);
		if (hit) return hit.json() as Promise<T>;
	}
	const res = await fetch(url, { ...init, headers: { "user-agent": UA, accept: "application/json", ...(init.headers ?? {}) } });
	if (!res.ok) throw new SourceError(res.status === 404 ? "not found" : `upstream ${res.status}`);
	const body = await res.text();
	if (body.length > 200_000) throw new SourceError("too large");
	if (cache) {
		const put = cache.put(key, new Response(body, { headers: { "content-type": "application/json", "cache-control": `max-age=${ttl}` } }));
		if (ctx) ctx.waitUntil(put);
		else await put;
	}
	return JSON.parse(body) as T;
}

export class SourceError extends Error {}

function gh(env: Env): Record<string, string> {
	const h: Record<string, string> = { "x-github-api-version": "2022-11-28" };
	if (env.GITHUB_TOKEN) h.authorization = `Bearer ${env.GITHUB_TOKEN}`;
	return h;
}

export async function resolveShield(shield: ShieldConfig, env: Env, ctx?: ExecutionContext): Promise<ShieldData> {
	const p = shield.params;
	switch (shield.source) {
		case "static":
			return { label: shield.label ?? "", message: shield.message ?? "", color: shield.color ?? "blue", ttl: 86400 };
		case "github-stars":
		case "github-forks": {
			const repo = await cachedJson<{ stargazers_count: number; forks_count: number }>(`https://api.github.com/repos/${p.repo}`, { headers: gh(env) }, 3600, ctx);
			const stars = shield.source === "github-stars";
			return { label: stars ? "stars" : "forks", message: compact(stars ? repo.stargazers_count : repo.forks_count), color: "blue", ttl: 3600 };
		}
		case "github-license": {
			const repo = await cachedJson<{ license: { spdx_id: string } | null }>(`https://api.github.com/repos/${p.repo}`, { headers: gh(env) }, 3600, ctx);
			const id = repo.license?.spdx_id;
			return { label: "license", message: id && id !== "NOASSERTION" ? id : "not specified", color: id ? "blue" : "lightgrey", ttl: 3600 };
		}
		case "github-release": {
			const rel = await cachedJson<{ tag_name: string }>(`https://api.github.com/repos/${p.repo}/releases/latest`, { headers: gh(env) }, 3600, ctx);
			return { label: "release", message: rel.tag_name, color: "blue", ttl: 3600 };
		}
		case "github-actions": {
			const qs = new URLSearchParams({ per_page: "1", ...(p.branch ? { branch: p.branch } : {}) });
			const runs = await cachedJson<{ workflow_runs: { status: string; conclusion: string | null }[] }>(
				`https://api.github.com/repos/${p.repo}/actions/workflows/${encodeURIComponent(p.workflow ?? "")}/runs?${qs}`,
				{ headers: gh(env) },
				300,
				ctx,
			);
			const run = runs.workflow_runs[0];
			const label = (p.workflow ?? "build").replace(/\.ya?ml$/, "");
			if (!run) return { label, message: "no runs", color: "lightgrey", ttl: 300 };
			if (run.status !== "completed") return { label, message: "running", color: "yellow", ttl: 300 };
			const ok = run.conclusion === "success";
			return { label, message: ok ? "passing" : run.conclusion ?? "unknown", color: ok ? "brightgreen" : "red", ttl: 300 };
		}
		case "npm-version": {
			const pkg = await cachedJson<{ version: string }>(`https://registry.npmjs.org/${p.package}/latest`, {}, 3600, ctx);
			return { label: "npm", message: `v${pkg.version}`, color: "blue", ttl: 3600 };
		}
		case "npm-downloads": {
			const period = p.period ?? "month";
			const d = await cachedJson<{ downloads: number }>(`https://api.npmjs.org/downloads/point/last-${period}/${p.package}`, {}, 3600, ctx);
			const suffix = period === "week" ? "/week" : period === "year" ? "/year" : "/month";
			return { label: "downloads", message: `${compact(d.downloads)}${suffix}`, color: "brightgreen", ttl: 3600 };
		}
		case "endpoint": {
			// shields 的 endpoint 格式：{ schemaVersion: 1, label, message, color, labelColor, isError }
			const e = await cachedJson<{ label?: string; message?: string; color?: string; isError?: boolean; cacheSeconds?: number }>(p.url ?? "", {}, 300, ctx);
			if (typeof e.message !== "string") throw new SourceError("invalid endpoint");
			return { label: String(e.label ?? ""), message: e.message.slice(0, 80), color: e.isError ? "red" : String(e.color ?? "blue"), ttl: 300 };
		}
	}
}
