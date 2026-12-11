import { z } from "zod";
import { ok, readJson } from "@/server/http";
import { ownedWall, purge } from "@/server/wall-api";
import { reorderBadges } from "@/server/walls";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const o = await ownedWall(request, (await params).id);
	if ("response" in o) return o.response;
	const body = await readJson(request, z.object({ order: z.array(z.string().max(32)).max(500) }));
	if (!body.ok) return body.response;
	await reorderBadges(o.env.DB, o.wall.id, body.data.order);
	await purge(o.wall.id);
	return ok({ ok: true });
}
