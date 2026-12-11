import { getEnv } from "@/server/env";
import { ok } from "@/server/http";
import { adminGuard } from "@/server/admin-api";
import { searchUsers, searchWalls } from "@/server/admin";

export async function GET(request: Request) {
	const g = await adminGuard(request);
	if ("response" in g) return g.response;
	const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 100);
	const env = getEnv();
	const [walls, users] = await Promise.all([searchWalls(env, q), searchUsers(env, q)]);
	return ok({ walls, users });
}
