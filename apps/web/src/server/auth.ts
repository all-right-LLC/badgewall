import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { captcha, emailOTP } from "better-auth/plugins";
import { D1Dialect } from "kysely-d1";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { config, getEnv, type Env } from "./env";
import { getSiteSettings } from "./site-settings";

/**
 * 登入：Email 驗證碼（主要）和 GitHub（有設定才開）。
 * 沒有綁定寄信服務時，驗證碼印在 Worker 日誌（wrangler tail），適合只有自己一個人的自架站。
 */
export function createAuth(env: Env) {
	const cfg = config(env);
	// GitHub 登入：Better Auth 預設只要 read:user 和 user:email（讀得到設成私人的 Email），沒有任何倉庫權限
	const github = env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET ? { clientId: env.GITHUB_CLIENT_ID, clientSecret: env.GITHUB_CLIENT_SECRET } : null;
	if (!env.BETTER_AUTH_SECRET && !cfg.dev) throw new Error("BETTER_AUTH_SECRET is not set");
	return betterAuth({
		appName: "Badgewall",
		baseURL: cfg.appUrl,
		basePath: "/api/auth",
		secret: env.BETTER_AUTH_SECRET || "badgewall-dev-secret-do-not-use-in-production",
		trustedOrigins: [cfg.appUrl],
		advanced: { ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] } },
		database: { dialect: new D1Dialect({ database: env.DB }), type: "sqlite", transaction: false },
		rateLimit: { enabled: true, storage: "database", window: 60, max: 30 },
		user: { additionalFields: { banned: { type: "boolean", required: false, input: false, defaultValue: false } }, deleteUser: { enabled: true } },
		socialProviders: github ? { github } : {},
		// 同一個 Email 用驗證碼和 GitHub 登入都是同一個帳號（GitHub 只回傳已驗證的主要 Email）
		// 從帳號設定手動連結時允許 Email 不同；Email 驗證碼一定能登入，所以可以解除最後一個連結
		account: { accountLinking: { enabled: true, trustedProviders: ["github"], allowDifferentEmails: true, allowUnlinkingAll: true } },
		databaseHooks: {
			user: {
				create: {
					before: async (user) => {
						const email = user.email.toLowerCase();
						const site = await getSiteSettings(env);
						const allowed = site.registration === "open" || email === cfg.adminEmail || site.allowedEmails.includes(email);
						if (!allowed) throw new APIError("FORBIDDEN", { message: "REGISTRATION_CLOSED" });
						const name = (user.name || email.split("@")[0]).slice(0, 60);
						return { data: { ...user, name } };
					},
				},
			},
			session: {
				create: {
					before: async (session) => {
						const row = await env.DB.prepare('SELECT banned FROM "user" WHERE id = ?').bind(session.userId).first<{ banned: number }>();
						if (row?.banned) throw new APIError("FORBIDDEN", { message: "ACCOUNT_SUSPENDED" });
						return { data: session };
					},
				},
			},
		},
		plugins: [
			// 有設 Turnstile 時，寄驗證碼前要先通過人機驗證（每寄一次都花一封信）
			...(cfg.turnstileSiteKey && env.TURNSTILE_SECRET_KEY ? [captcha({ provider: "cloudflare-turnstile", secretKey: env.TURNSTILE_SECRET_KEY, endpoints: ["/email-otp/send-verification-otp"] })] : []),
			emailOTP({
				storeOTP: "hashed",
				otpLength: 6,
				expiresIn: 600,
				async sendVerificationOTP({ email, otp }) {
					if (env.EMAIL && env.EMAIL_FROM) {
						await env.EMAIL.send({
							to: email,
							from: env.EMAIL_FROM,
							subject: `Your Badgewall sign-in code: ${otp}`,
							text: `Your Badgewall sign-in code is ${otp}\n\nIt expires in 10 minutes. If you didn't request it, you can ignore this email.\n\n${cfg.appUrl}`,
						});
						return;
					}
					// 沒設寄信：印在日誌。開放註冊時會警告，因為其他人收不到驗證碼。
					if (!cfg.dev && (await getSiteSettings(env)).registration === "open") console.warn("EMAIL binding is not configured; users cannot receive sign-in codes");
					console.log(`[badgewall] sign-in code for ${email}: ${otp}`);
				},
			}),
		],
	});
}

export type Auth = ReturnType<typeof createAuth>;

let cached: { env: Env; auth: Auth } | null = null;
export function auth() {
	const env = getEnv();
	if (cached?.env !== env) cached = { env, auth: createAuth(env) };
	return cached.auth;
}

export async function getSession() {
	return auth().api.getSession({ headers: await headers() });
}

/** 控制台頁面用：沒登入就導到登入頁（版面和頁面是同時渲染的，頁面也要自己檢查） */
export async function requireSession() {
	const session = await getSession();
	if (!session) redirect("/app/sign-in");
	return session;
}

export function isAdminEmail(email: string) {
	const admin = config(getEnv()).adminEmail;
	return Boolean(admin) && email.toLowerCase() === admin;
}

/** 管理員專用頁面和 API 用 */
export async function requireAdmin() {
	const session = await requireSession();
	if (!isAdminEmail(session.user.email)) redirect("/app");
	return session;
}

export function authMethods(env: Env) {
	return { github: Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET), email: true };
}
