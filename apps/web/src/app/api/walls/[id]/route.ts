import { wallPatchSchema } from "@/lib/model";
import { ok, readJson } from "@/server/http";
import { purge, ownedWall } from "@/server/wall-api";
import { deleteWall, listBadges, updateWall } from "@/server/walls";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Ctx) {
	const o = await ownedWall(request, (await params).id);
	if ("response" in o) return o.response;
	return ok({ wall: o.wall, badges: await listBadges(o.env.DB, o.wall.id) });
}

export async function PATCH(request: Request, { params }: Ctx) {
	const o = await ownedWall(request, (await params).id);
	if ("response" in o) return o.response;
	const body = await readJson(request, wallPatchSchema);
	if (!body.ok) return body.response;
	const settings = body.data.settings ? { ...body.data.settings } : undefined;
	// 管理員鎖定時不能關掉 Powered by
	if (settings && o.site.poweredByLocked) settings.poweredBy = true;
	await updateWall(o.env.DB, o.wall, { name: body.data.name, siteUrl: body.data.siteUrl, settings });
	await purge(o.wall.id);
	return ok({ ok: true });
}

export async function DELETE(request: Request, { params }: Ctx) {
	const o = await ownedWall(request, (await params).id);
	if ("response" in o) return o.response;
	await deleteWall(o.env.DB, o.wall.id, o.user.id);
	await purge(o.wall.id);
	return ok({ ok: true });
}

