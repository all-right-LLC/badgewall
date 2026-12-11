import { z } from "zod";
import { getEnv } from "@/server/env";
import { error, ok, readJson } from "@/server/http";
import { adminGuard } from "@/server/admin-api";
import { isAdminEmail } from "@/server/auth";
import { setUserBanned, wallIdsOfUser } from "@/server/admin";
import { purge } from "@/server/wall-api";

/** 停權或恢復帳號；管理員自己不能被停權 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const g = await adminGuard(request, true);
	if ("response" in g) return g.response;
	const body = await readJson(request, z.object({ banned: z.boolean() }));
	if (!body.ok) return body.response;
	const { id } = await params;
	const env = getEnv();
	const user = await env.DB.prepare('SELECT email FROM "user" WHERE id = ?').bind(id).first<{ email: string }>();
	if (!user) return error(404, "NOT_FOUND");
	if (isAdminEmail(user.email)) return error(400, "CANNOT_BAN_ADMIN");
	await setUserBanned(env, id, body.data.banned);
	// 他的牆嵌入快取一起清掉
	for (const wallId of await wallIdsOfUser(env, id)) await purge(wallId);
	return ok({ ok: true });
}
