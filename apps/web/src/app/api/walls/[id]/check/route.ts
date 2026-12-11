import { ok } from "@/server/http";
import { checkWall } from "@/server/health";
import { ownedWall } from "@/server/wall-api";
import { listBadges } from "@/server/walls";

/** 立即檢查這面牆的所有徽章 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
	const o = await ownedWall(request, (await params).id);
	if ("response" in o) return o.response;
	await checkWall(o.env, o.wall.id);
	return ok({ badges: await listBadges(o.env.DB, o.wall.id) });
}
