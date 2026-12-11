import type { Env } from "./env";

/** 管理員的處理功能：檢舉、隱藏牆、停權 */

export type ReportRow = { id: string; wallId: string; wallName: string | null; wallHidden: boolean; ownerEmail: string | null; reason: string; contact: string | null; createdAt: number };
export type AdminWall = { id: string; name: string; siteUrl: string | null; hidden: boolean; ownerId: string; ownerEmail: string; badgeCount: number; openReports: number; createdAt: number };
export type AdminUser = { id: string; email: string; name: string; banned: boolean; wallCount: number; createdAt: number };

export async function openReports(env: Env): Promise<ReportRow[]> {
	const { results } = await env.DB.prepare(
		`SELECT r.id, r.wall_id, r.reason, r.contact, r.created_at, w.name AS wall_name, w.hidden AS wall_hidden, u.email AS owner_email
		 FROM report r LEFT JOIN wall w ON w.id = r.wall_id LEFT JOIN "user" u ON u.id = w.user_id
		 WHERE r.resolved_at IS NULL ORDER BY r.created_at DESC LIMIT 200`,
	).all<{ id: string; wall_id: string; reason: string; contact: string | null; created_at: number; wall_name: string | null; wall_hidden: number | null; owner_email: string | null }>();
	return results.map((r) => ({ id: r.id, wallId: r.wall_id, wallName: r.wall_name, wallHidden: !!r.wall_hidden, ownerEmail: r.owner_email, reason: r.reason, contact: r.contact, createdAt: r.created_at }));
}

export async function resolveReports(env: Env, ids: string[]) {
	if (!ids.length) return;
	await env.DB.batch(ids.map((id) => env.DB.prepare("UPDATE report SET resolved_at = ? WHERE id = ? AND resolved_at IS NULL").bind(Date.now(), id)));
}

/** 找牆：ID、名稱、網站、擁有者 Email 都能搜；沒有關鍵字時列最近的 */
export async function searchWalls(env: Env, q: string): Promise<AdminWall[]> {
	const like = `%${q.trim().replace(/[%_]/g, "")}%`;
	const { results } = await env.DB.prepare(
		`SELECT w.id, w.name, w.site_url, w.hidden, w.created_at, u.id AS owner_id, u.email AS owner_email,
		 (SELECT COUNT(*) FROM badge b WHERE b.wall_id = w.id) AS badge_count,
		 (SELECT COUNT(*) FROM report r WHERE r.wall_id = w.id AND r.resolved_at IS NULL) AS open_reports
		 FROM wall w JOIN "user" u ON u.id = w.user_id
		 WHERE ? = '%%' OR w.id LIKE ? OR w.name LIKE ? OR w.site_url LIKE ? OR u.email LIKE ?
		 ORDER BY open_reports DESC, w.created_at DESC LIMIT 50`,
	)
		.bind(like, like, like, like, like)
		.all<{ id: string; name: string; site_url: string | null; hidden: number; created_at: number; owner_id: string; owner_email: string; badge_count: number; open_reports: number }>();
	return results.map((r) => ({ id: r.id, name: r.name, siteUrl: r.site_url, hidden: !!r.hidden, ownerId: r.owner_id, ownerEmail: r.owner_email, badgeCount: r.badge_count, openReports: r.open_reports, createdAt: r.created_at }));
}

export async function searchUsers(env: Env, q: string): Promise<AdminUser[]> {
	const like = `%${q.trim().replace(/[%_]/g, "")}%`;
	const { results } = await env.DB.prepare(
		`SELECT u.id, u.email, u.name, u.banned, u.createdAt AS created_at, (SELECT COUNT(*) FROM wall w WHERE w.user_id = u.id) AS wall_count
		 FROM "user" u WHERE ? = '%%' OR u.email LIKE ? OR u.name LIKE ? ORDER BY u.createdAt DESC LIMIT 50`,
	)
		.bind(like, like, like)
		.all<{ id: string; email: string; name: string; banned: number; created_at: number; wall_count: number }>();
	return results.map((r) => ({ id: r.id, email: r.email, name: r.name, banned: !!r.banned, wallCount: r.wall_count, createdAt: r.created_at }));
}

export async function setWallHidden(env: Env, wallId: string, hidden: boolean) {
	const res = await env.DB.prepare("UPDATE wall SET hidden = ? WHERE id = ?").bind(hidden ? 1 : 0, wallId).run();
	// 隱藏時一併結案這面牆的檢舉
	if (hidden) await env.DB.prepare("UPDATE report SET resolved_at = ? WHERE wall_id = ? AND resolved_at IS NULL").bind(Date.now(), wallId).run();
	return (res.meta.changes ?? 0) > 0;
}

/** 停權：標記並登出所有裝置；停權期間他的牆也不會輸出（嵌入端點會查） */
export async function setUserBanned(env: Env, userId: string, banned: boolean) {
	const statements = [env.DB.prepare('UPDATE "user" SET banned = ?, updatedAt = ? WHERE id = ?').bind(banned ? 1 : 0, Date.now(), userId)];
	if (banned) statements.push(env.DB.prepare("DELETE FROM session WHERE userId = ?").bind(userId));
	await env.DB.batch(statements);
}

export async function wallIdsOfUser(env: Env, userId: string) {
	const { results } = await env.DB.prepare("SELECT id FROM wall WHERE user_id = ?").bind(userId).all<{ id: string }>();
	return results.map((r) => r.id);
}
