import { parseSettings, shieldSchema, type Badge, type BadgeInput, type Wall, type WallSettings } from "@/lib/model";
import { randomId } from "./ids";
import { firstHref, sanitizeHtml } from "@/lib/sanitize-html";

/** html 類的 rel 寫在它自己的 HTML 裡 */
function relOf(input: BadgeInput) {
	return input.kind === "html" ? null : input.rel || null;
}

/** 牆和徽章的資料存取。所有修改都檢查擁有者。 */

type WallRow = { id: string; user_id: string; name: string; site_url: string | null; settings: string; hidden: number; created_at: number; updated_at: number };
type BadgeRow = {
	id: string;
	wall_id: string;
	kind: "image" | "shield" | "html";
	name: string;
	href: string | null;
	img_light: string | null;
	img_dark: string | null;
	width: number | null;
	height: number | null;
	rel: string | null;
	adapt: Badge["adapt"];
	shield: string | null;
	html: string | null;
	position: number;
	visible: number;
	health: Badge["health"];
	health_detail: string | null;
	checked_at: number | null;
};

export function toWall(r: WallRow): Wall {
	return { id: r.id, name: r.name, siteUrl: r.site_url, settings: parseSettings(r.settings), hidden: !!r.hidden, createdAt: r.created_at, updatedAt: r.updated_at };
}

export function toBadge(r: BadgeRow): Badge {
	let shield = null;
	if (r.shield) {
		try {
			const parsed = shieldSchema.safeParse(JSON.parse(r.shield));
			shield = parsed.success ? parsed.data : null;
		} catch {
			shield = null;
		}
	}
	return {
		id: r.id,
		kind: r.kind,
		name: r.name,
		href: r.href,
		imgLight: r.img_light,
		imgDark: r.img_dark,
		width: r.width,
		height: r.height,
		rel: r.rel,
		adapt: r.adapt ?? "none",
		html: r.html,
		shield,
		position: r.position,
		visible: !!r.visible,
		health: r.health,
		healthDetail: r.health_detail,
		checkedAt: r.checked_at,
	};
}

export class LimitError extends Error {
	constructor(public code: "WALL_LIMIT" | "BADGE_LIMIT") {
		super(code);
	}
}

export async function listWalls(db: D1Database, userId: string) {
	const { results } = await db
		.prepare(
			`SELECT w.*, (SELECT COUNT(*) FROM badge b WHERE b.wall_id = w.id) AS badge_count,
			 (SELECT COUNT(*) FROM badge b WHERE b.wall_id = w.id AND b.health = 'broken') AS broken_count,
			 (SELECT COALESCE(SUM(requests), 0) FROM wall_daily d WHERE d.wall_id = w.id AND d.day >= ?) AS requests_30d
			 FROM wall w WHERE w.user_id = ? ORDER BY w.created_at DESC`,
		)
		.bind(dayKey(Date.now() - 29 * 86400_000), userId)
		.all<WallRow & { badge_count: number; broken_count: number; requests_30d: number }>();
	return results.map((r) => ({ ...toWall(r), badgeCount: r.badge_count, brokenCount: r.broken_count, requests30d: r.requests_30d }));
}
export type WallSummary = Awaited<ReturnType<typeof listWalls>>[number];

export async function getWall(db: D1Database, id: string, userId?: string) {
	const row = userId
		? await db.prepare("SELECT * FROM wall WHERE id = ? AND user_id = ?").bind(id, userId).first<WallRow>()
		: await db.prepare("SELECT * FROM wall WHERE id = ?").bind(id).first<WallRow>();
	return row ? toWall(row) : null;
}

export async function listBadges(db: D1Database, wallId: string) {
	const { results } = await db.prepare("SELECT * FROM badge WHERE wall_id = ? ORDER BY position, created_at").bind(wallId).all<BadgeRow>();
	return results.map(toBadge);
}

export async function getBadge(db: D1Database, id: string) {
	const row = await db.prepare("SELECT * FROM badge WHERE id = ?").bind(id).first<BadgeRow>();
	return row ? toBadge(row) : null;
}

export async function createWall(db: D1Database, userId: string, input: { name: string; siteUrl?: string | null; settings: WallSettings }, maxWalls: number) {
	const count = await db.prepare("SELECT COUNT(*) AS n FROM wall WHERE user_id = ?").bind(userId).first<{ n: number }>();
	if ((count?.n ?? 0) >= maxWalls) throw new LimitError("WALL_LIMIT");
	const now = Date.now();
	const id = randomId(12);
	await db
		.prepare("INSERT INTO wall (id, user_id, name, site_url, settings, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
		.bind(id, userId, input.name, input.siteUrl || null, JSON.stringify(input.settings), now, now)
		.run();
	return id;
}

export async function updateWall(db: D1Database, wall: Wall, patch: { name?: string; siteUrl?: string | null; settings?: Partial<WallSettings> }) {
	const settings = { ...wall.settings, ...patch.settings };
	await db
		.prepare("UPDATE wall SET name = ?, site_url = ?, settings = ?, updated_at = ? WHERE id = ?")
		.bind(patch.name ?? wall.name, patch.siteUrl === undefined ? wall.siteUrl : patch.siteUrl || null, JSON.stringify(settings), Date.now(), wall.id)
		.run();
}

export async function deleteWall(db: D1Database, id: string, userId: string) {
	await db.prepare("DELETE FROM wall WHERE id = ? AND user_id = ?").bind(id, userId).run();
}

export class InvalidHtmlError extends Error {}

/** 存進資料庫的欄位；html 類在這裡清理，清完是空的就拒絕 */
function badgeColumns(input: BadgeInput) {
	if (input.kind === "html") {
		const html = sanitizeHtml(input.html);
		if (!html) throw new InvalidHtmlError("INVALID_HTML");
		return { href: firstHref(html), img_light: null, img_dark: null, width: null, height: input.height ? Math.round(input.height) : null, shield: null, html, adapt: "none" as const };
	}
	if (input.kind === "image") {
		return {
			href: input.href,
			img_light: input.imgLight,
			img_dark: input.imgDark || null,
			width: input.width ?? null,
			height: input.height ?? null,
			shield: null,
			html: null,
			// 有深色圖片就不需要反轉
			adapt: input.imgDark ? ("none" as const) : (input.adapt ?? "none"),
		};
	}
	return { href: input.href || null, img_light: null, img_dark: null, width: null, height: null, shield: JSON.stringify(input.shield), html: null, adapt: "none" as const };
}

export async function addBadges(db: D1Database, wallId: string, inputs: BadgeInput[], maxBadges: number) {
	const stats = await db.prepare("SELECT COUNT(*) AS n, COALESCE(MAX(position), -1) AS p FROM badge WHERE wall_id = ?").bind(wallId).first<{ n: number; p: number }>();
	if ((stats?.n ?? 0) + inputs.length > maxBadges) throw new LimitError("BADGE_LIMIT");
	// 先全部清理檢查，有一個不合格就整批不存
	inputs.forEach(badgeColumns);
	const now = Date.now();
	let position = (stats?.p ?? -1) + 1;
	const ids: string[] = [];
	const statements = inputs.map((input) => {
		const id = randomId(14);
		ids.push(id);
		const c = badgeColumns(input);
		return db
			.prepare(
				`INSERT INTO badge (id, wall_id, kind, name, href, img_light, img_dark, width, height, rel, adapt, shield, html, position, visible, created_at, updated_at)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
			)
			.bind(id, wallId, input.kind, input.name, c.href, c.img_light, c.img_dark, c.width, c.height, relOf(input), c.adapt, c.shield, c.html, position++, input.visible === false ? 0 : 1, now, now);
	});
	statements.push(db.prepare("UPDATE wall SET updated_at = ? WHERE id = ?").bind(now, wallId));
	await db.batch(statements);
	return ids;
}

export async function updateBadge(db: D1Database, wallId: string, badgeId: string, input: BadgeInput) {
	const c = badgeColumns(input);
	const now = Date.now();
	await db.batch([
		db
			.prepare(
				`UPDATE badge SET kind = ?, name = ?, href = ?, img_light = ?, img_dark = ?, width = ?, height = ?, rel = ?, adapt = ?, shield = ?, html = ?, visible = ?,
				 health = 'unknown', health_detail = NULL, checked_at = NULL, notified_at = NULL, updated_at = ? WHERE id = ? AND wall_id = ?`,
			)
			.bind(input.kind, input.name, c.href, c.img_light, c.img_dark, c.width, c.height, relOf(input), c.adapt, c.shield, c.html, input.visible === false ? 0 : 1, now, badgeId, wallId),
		db.prepare("UPDATE wall SET updated_at = ? WHERE id = ?").bind(now, wallId),
	]);
}

export async function setBadgeVisible(db: D1Database, wallId: string, badgeId: string, visible: boolean) {
	const now = Date.now();
	await db.batch([
		db.prepare("UPDATE badge SET visible = ?, updated_at = ? WHERE id = ? AND wall_id = ?").bind(visible ? 1 : 0, now, badgeId, wallId),
		db.prepare("UPDATE wall SET updated_at = ? WHERE id = ?").bind(now, wallId),
	]);
}

export async function deleteBadge(db: D1Database, wallId: string, badgeId: string) {
	await db.batch([
		db.prepare("DELETE FROM badge WHERE id = ? AND wall_id = ?").bind(badgeId, wallId),
		db.prepare("UPDATE wall SET updated_at = ? WHERE id = ?").bind(Date.now(), wallId),
	]);
}

export async function reorderBadges(db: D1Database, wallId: string, order: string[]) {
	const now = Date.now();
	await db.batch([
		...order.map((id, i) => db.prepare("UPDATE badge SET position = ? WHERE id = ? AND wall_id = ?").bind(i, id, wallId)),
		db.prepare("UPDATE wall SET updated_at = ? WHERE id = ?").bind(now, wallId),
	]);
}

export function dayKey(ms: number) {
	return new Date(ms).toISOString().slice(0, 10);
}

/** 總覽用：每天的嵌入請求數（所有牆加總） */
export async function dailyRequests(db: D1Database, userId: string, days: number) {
	const since = dayKey(Date.now() - (days - 1) * 86400_000);
	const { results } = await db
		.prepare(
			`SELECT d.day AS day, SUM(d.requests) AS requests FROM wall_daily d JOIN wall w ON w.id = d.wall_id
			 WHERE w.user_id = ? AND d.day >= ? GROUP BY d.day ORDER BY d.day`,
		)
		.bind(userId, since)
		.all<{ day: string; requests: number }>();
	const map = new Map(results.map((r) => [r.day, r.requests]));
	const out: { day: string; requests: number }[] = [];
	for (let i = days - 1; i >= 0; i--) {
		const day = dayKey(Date.now() - i * 86400_000);
		out.push({ day, requests: map.get(day) ?? 0 });
	}
	return out;
}

export async function wallDailyRequests(db: D1Database, wallId: string, days: number) {
	const since = dayKey(Date.now() - (days - 1) * 86400_000);
	const { results } = await db.prepare("SELECT day, requests FROM wall_daily WHERE wall_id = ? AND day >= ? ORDER BY day").bind(wallId, since).all<{ day: string; requests: number }>();
	const map = new Map(results.map((r) => [r.day, r.requests]));
	const out: { day: string; requests: number }[] = [];
	for (let i = days - 1; i >= 0; i--) {
		const day = dayKey(Date.now() - i * 86400_000);
		out.push({ day, requests: map.get(day) ?? 0 });
	}
	return out;
}
