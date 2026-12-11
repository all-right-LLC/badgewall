import { NextResponse } from "next/server";
import type { z } from "zod";
import { getSession } from "./auth";
import { getEnv } from "./env";

/** API 共用：登入檢查、錯誤格式 */
export function error(status: number, code: string, details?: unknown) {
	return NextResponse.json({ error: code, ...(details ? { details } : {}) }, { status, headers: { "cache-control": "no-store" } });
}

export function ok<T>(data: T, status = 200) {
	return NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
}

export async function requireUser() {
	const session = await getSession();
	if (!session || (session.user as { banned?: boolean }).banned) return null;
	return session.user;
}

export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<{ ok: true; data: z.infer<S> } | { ok: false; response: Response }> {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return { ok: false, response: error(400, "INVALID_JSON") };
	}
	const parsed = schema.safeParse(body);
	if (!parsed.success) return { ok: false, response: error(400, "INVALID_INPUT", parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))) };
	return { ok: true, data: parsed.data };
}

/** 同源檢查：擋掉別的網站用使用者的 cookie 發請求 */
export function sameOrigin(request: Request) {
	const origin = request.headers.get("origin");
	if (!origin) return true;
	const env = getEnv();
	const allowed = new URL(String(env.APP_URL ?? "http://localhost:3000")).origin;
	return origin === allowed || origin === new URL(request.url).origin;
}
