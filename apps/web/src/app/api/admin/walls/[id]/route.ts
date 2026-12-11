import { z } from "zod";
import { getEnv } from "@/server/env";
import { error, ok, readJson } from "@/server/http";
import { adminGuard } from "@/server/admin-api";
import { setWallHidden } from "@/server/admin";
import { purge } from "@/server/wall-api";

/** 隱藏或恢復一面牆（隱藏後嵌入端點回 404） */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const g = await adminGuard(request, true);
	if ("response" in g) return g.response;
	const body = await readJson(request, z.object({ hidden: z.boolean() }));
	if (!body.ok) return body.response;
	const { id } = await params;
	if (!(await setWallHidden(getEnv(), id, body.data.hidden))) return error(404, "NOT_FOUND");
	await purge(id);
	return ok({ ok: true });
}
