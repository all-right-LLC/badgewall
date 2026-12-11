import { z } from "zod";
import { getEnv } from "@/server/env";
import { ok, readJson } from "@/server/http";
import { adminGuard } from "@/server/admin-api";
import { openReports, resolveReports } from "@/server/admin";

export async function GET(request: Request) {
	const g = await adminGuard(request);
	if ("response" in g) return g.response;
	return ok({ reports: await openReports(getEnv()) });
}

/** 結案（不處理牆，只標記看過） */
export async function POST(request: Request) {
	const g = await adminGuard(request, true);
	if ("response" in g) return g.response;
	const body = await readJson(request, z.object({ ids: z.array(z.string().max(32)).min(1).max(200) }));
	if (!body.ok) return body.response;
	await resolveReports(getEnv(), body.data.ids);
	return ok({ ok: true });
}
