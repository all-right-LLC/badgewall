import type { Env } from "./env";

/** 驗證 Turnstile 權杖；沒設 Turnstile 時一律通過 */
export async function verifyTurnstile(env: Env, token: string | undefined, ip: string | null): Promise<boolean> {
	if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) return true;
	if (!token) return false;
	try {
		const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token, ...(ip ? { remoteip: ip } : {}) }),
			signal: AbortSignal.timeout(8000),
		});
		const data = (await res.json()) as { success?: boolean };
		return Boolean(data.success);
	} catch {
		return false;
	}
}
