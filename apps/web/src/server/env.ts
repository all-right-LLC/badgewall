import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Worker 的綁定和設定；secrets 和選填的寄信綁定不在 wrangler.jsonc，所以另外宣告 */
export type Env = CloudflareEnv & {
	BETTER_AUTH_SECRET?: string;
	SIGNING_KEY?: string;
	GITHUB_CLIENT_ID?: string;
	GITHUB_CLIENT_SECRET?: string;
	GITHUB_TOKEN?: string;
	SAFE_BROWSING_KEY?: string;
	/** Cloudflare Turnstile（選填，兩個都設才啟用） */
	TURNSTILE_SITE_KEY?: string;
	TURNSTILE_SECRET_KEY?: string;
	/** Cloudflare Email Service 的 send_email 綁定（選填） */
	EMAIL?: { send(message: { to: string; from: string | { email: string; name: string }; subject: string; text: string; html?: string }): Promise<unknown> };
	EMAIL_FROM?: string;
	NEXTJS_ENV?: string;
};

export function getEnv(): Env {
	return getCloudflareContext().env as Env;
}

/** 只放啟動時就要知道、或不適合放資料庫的設定；其他可調整的在 site-settings.ts */
export type Config = {
	appUrl: string;
	adminEmail: string;
	dev: boolean;
	/** 有設 Turnstile 時的公開 site key（給前端顯示驗證框），沒設是 null */
	turnstileSiteKey: string | null;
};

export function config(env: Env): Config {
	return {
		appUrl: String(env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
		adminEmail: String(env.ADMIN_EMAIL ?? "").trim().toLowerCase(),
		dev: env.NEXTJS_ENV === "development" || process.env.NODE_ENV === "development",
		turnstileSiteKey: env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY ? env.TURNSTILE_SITE_KEY : null,
	};
}
