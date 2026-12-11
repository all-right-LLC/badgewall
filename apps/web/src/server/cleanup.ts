import type { Env } from "./env";

/**
 * 定期清掉過期的登入資料（隱私政策承諾「登入紀錄會自己到期」）：
 * - rateLimit：Better Auth 以「IP|路徑」為鍵的計數，保留一天
 * - session、verification：過期就刪
 * Better Auth 在 D1 上把時間存成 ISO 字串，也可能是毫秒數字，兩種都處理。
 */
export const RATE_LIMIT_KEEP_MS = 24 * 60 * 60 * 1000;

function expiredClause(column: string) {
	return `(typeof(${column}) = 'text' AND ${column} < ?1) OR (typeof(${column}) IN ('integer', 'real') AND ${column} < ?2)`;
}

export async function cleanupAuthData(env: Env, now = Date.now()) {
	const iso = new Date(now).toISOString();
	await env.DB.batch([
		env.DB.prepare("DELETE FROM rateLimit WHERE lastRequest < ?").bind(now - RATE_LIMIT_KEEP_MS),
		env.DB.prepare(`DELETE FROM session WHERE ${expiredClause("expiresAt")}`).bind(iso, now),
		env.DB.prepare(`DELETE FROM verification WHERE ${expiredClause("expiresAt")}`).bind(iso, now),
	]);
}
