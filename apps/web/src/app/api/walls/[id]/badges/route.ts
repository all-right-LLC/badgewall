import { ok, readJson, error } from "@/server/http";
import { badgeList, checkSafety, ownedWall, purge } from "@/server/wall-api";
import { addBadges, InvalidHtmlError, LimitError } from "@/server/walls";

type Ctx = { params: Promise<{ id: string }> };

/** 新增徽章：本文是一個陣列（貼一段嵌入碼可能一次解析出好幾個） */
export async function POST(request: Request, { params }: Ctx) {
	const o = await ownedWall(request, (await params).id);
	if ("response" in o) return o.response;
	const body = await readJson(request, badgeList);
	if (!body.ok) return body.response;
	const unsafe = await checkSafety(body.data);
	if (unsafe) return unsafe;
	try {
		const ids = await addBadges(o.env.DB, o.wall.id, body.data, o.site.maxBadges);
		await purge(o.wall.id);
		return ok({ ids }, 201);
	} catch (e) {
		if (e instanceof LimitError) return error(409, e.code, { max: o.site.maxBadges });
		if (e instanceof InvalidHtmlError) return error(400, "INVALID_HTML");
		throw e;
	}
}
