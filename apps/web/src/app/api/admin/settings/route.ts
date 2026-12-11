import { siteSettingsPatchSchema } from "@/lib/model";
import { getSession, isAdminEmail } from "@/server/auth";
import { getEnv } from "@/server/env";
import { error, ok, readJson, sameOrigin } from "@/server/http";
import { getSiteSettings, saveSiteSettings } from "@/server/site-settings";

async function admin() {
	const session = await getSession();
	return session && isAdminEmail(session.user.email) ? session : null;
}

export async function GET() {
	if (!(await admin())) return error(403, "FORBIDDEN");
	return ok({ settings: await getSiteSettings(getEnv()) });
}

export async function PUT(request: Request) {
	if (!sameOrigin(request)) return error(403, "BAD_ORIGIN");
	if (!(await admin())) return error(403, "FORBIDDEN");
	const body = await readJson(request, siteSettingsPatchSchema);
	if (!body.ok) return body.response;
	return ok({ settings: await saveSiteSettings(getEnv(), body.data) });
}
