import { badgeInputSchema, type BadgeInput } from "@/lib/model";
import { getEnv } from "./env";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { getSiteSettings } from "./site-settings";
import { error, requireUser, sameOrigin } from "./http";
import { unsafeUrls } from "./safety";
import { getWall } from "./walls";
import { purgeBadge, purgeWall } from "./embed/handler";

/** 取得登入者擁有的牆；失敗時回傳對應的錯誤回應 */
export async function ownedWall(request: Request, id: string) {
	if (!sameOrigin(request)) return { response: error(403, "BAD_ORIGIN") } as const;
	const user = await requireUser();
	if (!user) return { response: error(401, "UNAUTHORIZED") } as const;
	const env = getEnv();
	const wall = await getWall(env.DB, id, user.id);
	if (!wall) return { response: error(404, "NOT_FOUND") } as const;
	return { user, wall, env, site: await getSiteSettings(env) } as const;
}

export async function checkSafety(inputs: BadgeInput[]) {
	const urls = inputs.flatMap((b) => {
		if (b.kind === "image") return [b.href, b.imgLight, b.imgDark ?? ""];
		if (b.kind === "shield") return [b.href ?? "", b.shield.params.url ?? ""];
		// html 類：檢查清理後留下的所有連結和圖片
		return [...sanitizeHtml(b.html).matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
	});
	const bad = await unsafeUrls(getEnv(), urls);
	return bad.length ? error(422, "UNSAFE_URL", bad) : null;
}

export const badgeList = badgeInputSchema.array().min(1).max(100);

export async function purge(wallId: string, badgeIds: string[] = []) {
	await Promise.all([purgeWall(wallId), ...badgeIds.map(purgeBadge)]).catch(() => undefined);
}
