import type { Badge } from "@/lib/model";
import { config, type Env } from "./env";
import { getSiteSettings } from "./site-settings";
import { unsafeUrls } from "./safety";
import { listBadges, toBadge } from "./walls";

/**
 * 徽章健康檢查：圖片載得到、連結沒有 404（目錄站把產品下架時連結常變成 404）。
 * 排程每小時處理一批最久沒檢查的徽章（數量在站台設定調整），每個徽章最多一天檢查一次。
 */
const UA = "Mozilla/5.0 (compatible; BadgewallHealthCheck/1.0; +https://badgewall.dev)";
const DAY = 86400_000;

async function probe(url: string, image: boolean): Promise<string | null> {
	try {
		const res = await fetch(url, {
			headers: { "user-agent": UA, accept: image ? "image/*,*/*;q=0.5" : "text/html,*/*;q=0.5" },
			redirect: "follow",
			signal: AbortSignal.timeout(10_000),
		});
		// 只要狀態碼，不讀內文
		res.body?.cancel().catch(() => undefined);
		if (res.status === 404 || res.status === 410) return `${image ? "image" : "link"} ${res.status}`;
		// 403、429、5xx 多半是對方擋爬蟲或暫時故障，不算失效
		if (image && res.ok) {
			const type = res.headers.get("content-type") ?? "";
			if (type && !type.startsWith("image/") && !type.includes("octet-stream")) return `image is ${type.split(";")[0]}`;
		}
		return null;
	} catch (e) {
		// 連不上（DNS 失敗等）才算失效；逾時不算
		if (e instanceof Error && e.name === "TimeoutError") return null;
		return `${image ? "image" : "link"} unreachable`;
	}
}

export async function checkBadge(env: Env, badge: Badge): Promise<{ health: "ok" | "broken"; detail: string | null }> {
	const problems: string[] = [];
	if (badge.kind === "image" && badge.imgLight) {
		const p = await probe(badge.imgLight, true);
		if (p) problems.push(p);
	}
	if (badge.href) {
		const p = await probe(badge.href, false);
		if (p) problems.push(p);
	}
	const unsafe = await unsafeUrls(env, [badge.href ?? "", badge.imgLight ?? "", badge.imgDark ?? ""]);
	if (unsafe.length) problems.push("flagged by Safe Browsing");
	return problems.length ? { health: "broken", detail: problems.join(", ") } : { health: "ok", detail: null };
}

async function save(env: Env, badgeId: string, result: { health: string; detail: string | null }) {
	await env.DB.prepare("UPDATE badge SET health = ?, health_detail = ?, checked_at = ?, notified_at = CASE WHEN ? = 'ok' THEN NULL ELSE notified_at END WHERE id = ?")
		.bind(result.health, result.detail, Date.now(), result.health, badgeId)
		.run();
}

/** 控制台的「立即檢查」：一面牆全部檢查 */
export async function checkWall(env: Env, wallId: string) {
	const badges = await listBadges(env.DB, wallId);
	await Promise.all(
		badges.map(async (b) => {
			await save(env, b.id, await checkBadge(env, b));
		}),
	);
}

export async function runHealthChecks(env: Env) {
	const site = await getSiteSettings(env);
	const { results } = await env.DB.prepare(
		`SELECT b.* FROM badge b JOIN wall w ON w.id = b.wall_id WHERE w.hidden = 0 AND (b.checked_at IS NULL OR b.checked_at < ?)
		 ORDER BY b.checked_at IS NOT NULL, b.checked_at LIMIT ?`,
	)
		.bind(Date.now() - DAY, site.healthBatch)
		.all<Parameters<typeof toBadge>[0]>();
	for (const row of results) {
		const badge = toBadge(row);
		await save(env, badge.id, await checkBadge(env, badge));
	}
	if (site.healthEmail) await notifyBroken(env);
}

/** 新失效的徽章寄信通知擁有者（有設定寄信才寄），每個徽章只通知一次，恢復後重置 */
async function notifyBroken(env: Env) {
	if (!env.EMAIL || !env.EMAIL_FROM) return;
	const cfg = config(env);
	const { results } = await env.DB.prepare(
		`SELECT b.id, b.name, b.health_detail, w.id AS wall_id, w.name AS wall_name, u.email FROM badge b
		 JOIN wall w ON w.id = b.wall_id JOIN "user" u ON u.id = w.user_id
		 WHERE b.health = 'broken' AND b.notified_at IS NULL LIMIT 200`,
	).all<{ id: string; name: string; health_detail: string | null; wall_id: string; wall_name: string; email: string }>();
	const byEmail = new Map<string, typeof results>();
	for (const r of results) byEmail.set(r.email, [...(byEmail.get(r.email) ?? []), r]);
	for (const [email, rows] of byEmail) {
		const lines = rows.map((r) => `- ${r.name} (${r.wall_name}): ${r.health_detail ?? "broken"}\n  ${cfg.appUrl}/app/walls/${r.wall_id}`);
		try {
			await env.EMAIL.send({
				to: email,
				from: env.EMAIL_FROM,
				subject: `Badgewall: ${rows.length} badge${rows.length > 1 ? "s" : ""} need attention`,
				text: `These badges failed today's check:\n\n${lines.join("\n")}\n\nA directory may have removed your listing or changed its badge URL.\n\n${cfg.appUrl}/app`,
			});
			await env.DB.batch(rows.map((r) => env.DB.prepare("UPDATE badge SET notified_at = ? WHERE id = ?").bind(Date.now(), r.id)));
		} catch (e) {
			console.error("notify failed", e);
		}
	}
}
