import { DEFAULT_SETTINGS, wallInputSchema } from "@/lib/model";
import { getEnv } from "@/server/env";
import { getSiteSettings } from "@/server/site-settings";
import { error, ok, readJson, requireUser, sameOrigin } from "@/server/http";
import { createWall, LimitError, listWalls } from "@/server/walls";

export async function GET() {
	const user = await requireUser();
	if (!user) return error(401, "UNAUTHORIZED");
	return ok({ walls: await listWalls(getEnv().DB, user.id) });
}

export async function POST(request: Request) {
	if (!sameOrigin(request)) return error(403, "BAD_ORIGIN");
	const user = await requireUser();
	if (!user) return error(401, "UNAUTHORIZED");
	const body = await readJson(request, wallInputSchema);
	if (!body.ok) return body.response;
	const env = getEnv();
	const site = await getSiteSettings(env);
	const settings = { ...DEFAULT_SETTINGS, poweredBy: site.poweredByLocked || site.poweredByDefault, ...body.data.settings };
	try {
		const id = await createWall(env.DB, user.id, { name: body.data.name, siteUrl: body.data.siteUrl || null, settings }, site.maxWalls);
		return ok({ id }, 201);
	} catch (e) {
		if (e instanceof LimitError) return error(409, e.code, { max: site.maxWalls });
		throw e;
	}
}
