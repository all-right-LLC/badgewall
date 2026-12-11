import { z } from "zod";
import { getEnv } from "@/server/env";
import { error, ok, readJson } from "@/server/http";
import { ID_PATTERN, randomId } from "@/server/ids";
import { verifyTurnstile } from "@/server/turnstile";

/** 公開檢舉：任何人都能檢舉一面牆，管理員處理 */
export async function POST(request: Request) {
	const body = await readJson(request, z.object({ wallId: z.string().regex(ID_PATTERN), reason: z.string().trim().min(5).max(2000), contact: z.string().trim().max(200).optional(), turnstile: z.string().max(4096).optional() }));
	if (!body.ok) return body.response;
	const env = getEnv();
	if (!(await verifyTurnstile(env, body.data.turnstile, request.headers.get("cf-connecting-ip")))) return error(403, "CAPTCHA_FAILED");
	const wall = await env.DB.prepare("SELECT id FROM wall WHERE id = ?").bind(body.data.wallId).first();
	if (!wall) return error(404, "NOT_FOUND");
	const open = await env.DB.prepare("SELECT COUNT(*) AS n FROM report WHERE wall_id = ? AND resolved_at IS NULL").bind(body.data.wallId).first<{ n: number }>();
	if ((open?.n ?? 0) >= 20) return ok({ ok: true });
	await env.DB.prepare("INSERT INTO report (id, wall_id, reason, contact, created_at) VALUES (?, ?, ?, ?, ?)").bind(randomId(16), body.data.wallId, body.data.reason, body.data.contact ?? null, Date.now()).run();
	return ok({ ok: true }, 201);
}
