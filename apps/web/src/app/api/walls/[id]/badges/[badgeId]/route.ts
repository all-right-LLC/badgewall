import { z } from "zod";
import { badgeInputSchema } from "@/lib/model";
import { error, ok, readJson } from "@/server/http";
import { checkSafety, ownedWall, purge } from "@/server/wall-api";
import { deleteBadge, getBadge, InvalidHtmlError, setBadgeVisible, updateBadge } from "@/server/walls";

type Ctx = { params: Promise<{ id: string; badgeId: string }> };

async function load(request: Request, ctx: Ctx) {
	const { id, badgeId } = await ctx.params;
	const o = await ownedWall(request, id);
	if ("response" in o) return { response: o.response } as const;
	const badge = await getBadge(o.env.DB, badgeId);
	if (!badge) return { response: error(404, "NOT_FOUND") } as const;
	const owner = await o.env.DB.prepare("SELECT wall_id FROM badge WHERE id = ?").bind(badgeId).first<{ wall_id: string }>();
	if (owner?.wall_id !== o.wall.id) return { response: error(404, "NOT_FOUND") } as const;
	return { ...o, badge } as const;
}

export async function PUT(request: Request, ctx: Ctx) {
	const o = await load(request, ctx);
	if ("response" in o) return o.response;
	const body = await readJson(request, badgeInputSchema);
	if (!body.ok) return body.response;
	const unsafe = await checkSafety([body.data]);
	if (unsafe) return unsafe;
	try {
		await updateBadge(o.env.DB, o.wall.id, o.badge.id, body.data);
	} catch (e) {
		if (e instanceof InvalidHtmlError) return error(400, "INVALID_HTML");
		throw e;
	}
	await purge(o.wall.id, [o.badge.id]);
	return ok({ ok: true });
}

export async function PATCH(request: Request, ctx: Ctx) {
	const o = await load(request, ctx);
	if ("response" in o) return o.response;
	const body = await readJson(request, z.object({ visible: z.boolean() }));
	if (!body.ok) return body.response;
	await setBadgeVisible(o.env.DB, o.wall.id, o.badge.id, body.data.visible);
	await purge(o.wall.id);
	return ok({ ok: true });
}

export async function DELETE(request: Request, ctx: Ctx) {
	const o = await load(request, ctx);
	if ("response" in o) return o.response;
	await deleteBadge(o.env.DB, o.wall.id, o.badge.id);
	await purge(o.wall.id, [o.badge.id]);
	return ok({ ok: true });
}
