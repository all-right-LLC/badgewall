import { edgeCache } from "./cache";
import { SHIELD_STYLES, shieldSchema, THEMES, type ShieldConfig, type WallSettings } from "@/lib/model";
import { renderWallHtml, renderWallMarkdown, wallJson } from "@/lib/render-wall";
import { renderShield } from "@/lib/shield-svg";
import { config, type Env } from "../env";
import { getSiteSettings } from "../site-settings";
import { ID_PATTERN } from "../ids";
import { dayKey, getBadge, listBadges, toWall } from "../walls";
import { renderComposite } from "./composite";
import { shieldSvg } from "./shield-badge";
import { sign } from "./sign";

/**
 * 嵌入端點（不經過 Next.js，在 worker.ts 入口先攔下來處理；next dev 時由 route handler 轉進來）：
 *   /w/{id}.html|json|js|md|svg   一面牆
 *   /b/{badgeId}.svg              牆裡的 shields 徽章
 *   /badge/...                    不需要帳號的 shields 徽章（相容 shields.io 的常用網址）
 * 這些回應不放任何追蹤；只在 D1 記每面牆每天的請求數（站台設定可關）。
 */
const WALL_TTL = 60;

export function isEmbedPath(pathname: string) {
	return pathname.startsWith("/w/") || pathname.startsWith("/b/") || pathname.startsWith("/badge/");
}

const TYPES: Record<string, string> = {
	html: "text/html; charset=utf-8",
	json: "application/json; charset=utf-8",
	js: "text/javascript; charset=utf-8",
	md: "text/markdown; charset=utf-8",
	svg: "image/svg+xml; charset=utf-8",
};

function headers(ext: string, ttl: number, extra: Record<string, string> = {}) {
	return {
		"content-type": TYPES[ext] ?? "text/plain; charset=utf-8",
		"cache-control": `public, max-age=${ttl}, s-maxage=${ttl}`,
		"access-control-allow-origin": "*",
		"access-control-expose-headers": "badgewall-signature",
		"x-content-type-options": "nosniff",
		// SVG 和 HTML 片段直接開啟時也不讓它執行任何東西
		...(ext === "svg" ? { "content-security-policy": "default-src 'none'; img-src data:; style-src 'unsafe-inline'" } : {}),
		...extra,
	};
}

function notFound(ext = "txt") {
	if (ext === "svg") {
		const r = renderShield({ label: "badgewall", message: "not found", color: "lightgrey" });
		return new Response(r.svg, { status: 404, headers: headers("svg", 60) });
	}
	return new Response("Not found", { status: 404, headers: { "content-type": "text/plain", "access-control-allow-origin": "*", "cache-control": "public, max-age=60" } });
}

function cacheKey(url: URL) {
	// 查詢參數排序後當快取鍵，同一個網址不同順序算同一份
	const q = [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b));
	const qs = new URLSearchParams(q).toString();
	return new Request(`https://badgewall-cache.internal${url.pathname}${qs ? `?${qs}` : ""}`);
}

/** 牆修改後清掉這面牆的快取（只清得到目前這個資料中心；其他地方最多 60 秒後過期） */
export async function purgeWall(wallId: string) {
	const cache = edgeCache();
	if (!cache) return;
	await Promise.all(["html", "json", "js", "md", "svg"].map((ext) => cache.delete(new Request(`https://badgewall-cache.internal/w/${wallId}.${ext}`))));
}

export async function purgeBadge(badgeId: string) {
	const cache = edgeCache();
	if (cache) await cache.delete(new Request(`https://badgewall-cache.internal/b/${badgeId}.svg`));
}

function countRequest(env: Env, wallId: string, ctx: ExecutionContext) {
	ctx.waitUntil(
		(async () => {
			if (!(await getSiteSettings(env)).stats) return;
			await env.DB.prepare("INSERT INTO wall_daily (wall_id, day, requests) VALUES (?, ?, 1) ON CONFLICT(wall_id, day) DO UPDATE SET requests = requests + 1")
				.bind(wallId, dayKey(Date.now()))
				.run();
		})().catch(() => undefined),
	);
}

export async function handleEmbed(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
	if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, HEAD", "access-control-max-age": "86400" } });
	if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed", { status: 405 });
	const url = new URL(request.url);
	const cache = edgeCache();
	const key = cacheKey(url);

	const wallMatch = url.pathname.match(/^\/w\/([0-9a-zA-Z]+)\.(html|json|js|md|svg)$/);
	if (cache) {
		const hit = await cache.match(key);
		if (hit) {
			if (wallMatch) countRequest(env, wallMatch[1], ctx);
			return hit;
		}
	}

	let res: Response;
	try {
		if (wallMatch) res = await wallEndpoint(wallMatch[1], wallMatch[2], url, env, ctx);
		else if (url.pathname.startsWith("/b/")) res = await badgeEndpoint(url, env, ctx);
		else res = await publicBadgeEndpoint(url, env, ctx);
	} catch (e) {
		console.error("embed error", e);
		return new Response("Error", { status: 502, headers: { "content-type": "text/plain", "access-control-allow-origin": "*", "cache-control": "no-store" } });
	}
	if (res.ok) {
		if (wallMatch) countRequest(env, wallMatch[1], ctx);
		if (cache) ctx.waitUntil(cache.put(key, res.clone()));
	}
	return res;
}

async function loadPublicWall(env: Env, id: string) {
	if (!ID_PATTERN.test(id)) return null;
	const row = await env.DB.prepare('SELECT w.*, u.banned AS banned FROM wall w JOIN "user" u ON u.id = w.user_id WHERE w.id = ?')
		.bind(id)
		.first<Parameters<typeof toWall>[0] & { banned: number }>();
	if (!row || row.hidden || row.banned) return null;
	return { wall: toWall(row), badges: await listBadges(env.DB, id) };
}

async function wallEndpoint(id: string, ext: string, url: URL, env: Env, ctx: ExecutionContext) {
	const data = await loadPublicWall(env, id);
	if (!data) return notFound(ext);
	const cfg = config(env);
	const site = await getSiteSettings(env);
	// 嵌入網址可以帶 ?theme=auto|light|dark 蓋過牆的配色設定（例如網站跟著系統，但頁尾固定是深色）
	const themeParam = url.searchParams.get("theme");
	const theme = (THEMES as readonly string[]).includes(themeParam ?? "") ? (themeParam as WallSettings["theme"]) : data.wall.settings.theme;
	const settings = { ...data.wall.settings, theme };
	// 管理員鎖定時一律顯示，否則照每面牆的設定
	const render = { id, name: data.wall.name, settings, badges: data.badges, appUrl: cfg.appUrl, poweredBy: site.poweredByLocked || data.wall.settings.poweredBy };

	switch (ext) {
		case "html":
			return new Response(renderWallHtml(render), { headers: headers("html", WALL_TTL) });
		case "json": {
			const body = JSON.stringify(wallJson(render));
			const signature = await sign(body, env.SIGNING_KEY);
			return new Response(body, { headers: headers("json", WALL_TTL, signature ? { "badgewall-signature": signature } : {}) });
		}
		case "js": {
			// 插在 <script> 的位置，或填進 data-badgewall="{id}" 的元素。爬蟲不一定執行 JS，文件有註明。
			const html = renderWallHtml(render);
			const js = `(function(){var h=${JSON.stringify(html).replace(/</g, "\\u003c")};var s=document.currentScript;var t=document.querySelector('[data-badgewall-target="${id}"]');var d=document.createElement("div");d.innerHTML=h;var n=d.firstChild;if(t){t.innerHTML="";t.appendChild(n)}else if(s&&s.parentNode){s.parentNode.insertBefore(n,s)}})();`;
			return new Response(js, { headers: headers("js", WALL_TTL) });
		}
		case "md":
			return new Response(renderWallMarkdown(render), { headers: headers("md", WALL_TTL) });
		case "svg": {
			const maxWidth = Math.min(2000, Math.max(100, Number(url.searchParams.get("width")) || 880));
			const h = Number(url.searchParams.get("height"));
			// 圖片沒辦法跟著訪客切換，auto 時用淺色
			const svgTheme = theme === "dark" ? "dark" : "light";
			const svg = await renderComposite(data.badges, settings, { appUrl: cfg.appUrl, maxWidth, height: h > 0 && h <= 160 ? h : undefined, theme: svgTheme, env, ctx });
			return new Response(svg, { headers: headers("svg", 300) });
		}
	}
	return notFound();
}

async function badgeEndpoint(url: URL, env: Env, ctx: ExecutionContext) {
	const m = url.pathname.match(/^\/b\/([0-9a-zA-Z]+)\.svg$/);
	if (!m || !ID_PATTERN.test(m[1])) return notFound("svg");
	const badge = await getBadge(env.DB, m[1]);
	if (!badge || badge.kind !== "shield" || !badge.shield) return notFound("svg");
	const wall = await loadPublicWall(env, (await env.DB.prepare("SELECT wall_id FROM badge WHERE id = ?").bind(badge.id).first<{ wall_id: string }>())?.wall_id ?? "");
	if (!wall) return notFound("svg");
	const shield = applyQuery(badge.shield, url);
	const r = await shieldSvg(shield, env, ctx);
	return new Response(r.svg, { headers: headers("svg", Math.min(r.ttl, 3600)) });
}

/** 網址上的 style、label、color 可以覆寫設定（和 shields.io 一樣） */
function applyQuery(shield: ShieldConfig, url: URL): ShieldConfig {
	const style = url.searchParams.get("style");
	return {
		...shield,
		style: (SHIELD_STYLES as readonly string[]).includes(style ?? "") ? (style as ShieldConfig["style"]) : shield.style,
		label: url.searchParams.get("label") ?? shield.label,
		color: url.searchParams.get("color") ?? shield.color,
		labelColor: url.searchParams.get("labelColor") ?? shield.labelColor,
	};
}

/** shields.io 的靜態徽章跳脫規則：-- 是 -，__ 是 _，_ 是空白 */
function unescapePart(s: string) {
	return s.replace(/__/g, "\u0001").replace(/_/g, " ").replace(/\u0001/g, "_").replace(/\u0002/g, "-");
}

export function parseStaticBadge(spec: string) {
	const parts = decodeURIComponent(spec).replace(/--/g, "\u0002").split("-").map(unescapePart);
	if (parts.length === 2) return { label: "", message: parts[0], color: parts[1] };
	if (parts.length === 3) return { label: parts[0], message: parts[1], color: parts[2] };
	return null;
}

async function publicBadgeEndpoint(url: URL, env: Env, ctx: ExecutionContext) {
	const path = url.pathname.replace(/^\/badge\//, "");
	if (!path.endsWith(".svg")) return notFound("svg");
	const p = path.slice(0, -4).split("/");
	let shield: Partial<ShieldConfig> | null = null;
	const [a, b, ...rest] = p;
	if (p.length === 1) {
		const s = parseStaticBadge(p[0]);
		if (s) shield = { source: "static", label: s.label, message: s.message, color: s.color };
	} else if (a === "github" && rest.length >= 2) {
		const repo = `${rest[0]}/${rest[1]}`;
		if (b === "stars") shield = { source: "github-stars", params: { repo } };
		else if (b === "forks") shield = { source: "github-forks", params: { repo } };
		else if (b === "release" || b === "v") shield = { source: "github-release", params: { repo } };
		else if (b === "license") shield = { source: "github-license", params: { repo } };
		else if (b === "actions" && rest[2]) shield = { source: "github-actions", params: { repo, workflow: rest[2], branch: url.searchParams.get("branch") ?? undefined } };
	} else if (a === "npm" && b) {
		const pkg = rest.join("/");
		const period = { dw: "week", dm: "month", dy: "year" } as const;
		if (b === "v") shield = { source: "npm-version", params: { package: pkg } };
		else if (b in period) shield = { source: "npm-downloads", params: { package: pkg, period: period[b as keyof typeof period] } };
	}
	if (p.length === 1 && p[0] === "endpoint") shield = { source: "endpoint", params: { url: url.searchParams.get("url") ?? "" } };
	const parsed = shield ? shieldSchema.safeParse(shield) : null;
	if (!parsed?.success) return notFound("svg");
	const r = await shieldSvg(applyQuery(parsed.data, url), env, ctx);
	return new Response(r.svg, { headers: headers("svg", Math.min(r.ttl, 3600)) });
}
