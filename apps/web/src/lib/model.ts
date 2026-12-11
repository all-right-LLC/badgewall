import { z } from "zod";
import { isSafeUrl } from "./url";

/** 前後端共用的資料模型和驗證 */

export const LAYOUTS = ["row", "grid", "marquee"] as const;
export const ALIGNS = ["start", "center", "end"] as const;
export const THEMES = ["auto", "light", "dark"] as const;
/** 圖片徽章只有一種配色時，另一種模式的處理：照原樣、深色模式反轉顏色、淺色模式反轉顏色 */
export const ADAPTS = ["none", "invert-dark", "invert-light"] as const;
export type Adapt = (typeof ADAPTS)[number];
export const SHIELD_STYLES = ["flat", "flat-square", "for-the-badge"] as const;
export const SHIELD_SOURCES = [
	"static",
	"github-stars",
	"github-forks",
	"github-release",
	"github-license",
	"github-actions",
	"npm-version",
	"npm-downloads",
	"endpoint",
] as const;
export type ShieldSource = (typeof SHIELD_SOURCES)[number];

/** 每種來源要填的參數 */
export const SHIELD_PARAMS: Record<ShieldSource, readonly ("repo" | "workflow" | "branch" | "package" | "period" | "url")[]> = {
	static: [],
	"github-stars": ["repo"],
	"github-forks": ["repo"],
	"github-release": ["repo"],
	"github-license": ["repo"],
	"github-actions": ["repo", "workflow", "branch"],
	"npm-version": ["package"],
	"npm-downloads": ["package", "period"],
	endpoint: ["url"],
};

export { isSafeUrl } from "./url";

const safeUrl = z.string().trim().refine(isSafeUrl, { message: "URL_NOT_ALLOWED" });
const color = z
	.string()
	.trim()
	.regex(/^(#?[0-9a-fA-F]{3}|#?[0-9a-fA-F]{6}|[a-z]{3,20})$/, { message: "INVALID_COLOR" });

/** 牆設定的各欄位（不含預設值）；完整設定和部分更新共用 */
const wallSettingFields = {
	layout: z.enum(LAYOUTS),
	align: z.enum(ALIGNS),
	gap: z.number().int().min(0).max(64),
	/** 徽章高度（px）；0 表示用原始尺寸 */
	height: z.number().int().min(0).max(160),
	theme: z.enum(THEMES),
	poweredBy: z.boolean(),
	/** 跑馬燈一圈的秒數 */
	speed: z.number().int().min(5).max(300),
};

export const wallSettingsSchema = z.object({
	layout: wallSettingFields.layout.default("row"),
	align: wallSettingFields.align.default("center"),
	gap: wallSettingFields.gap.default(12),
	height: wallSettingFields.height.default(54),
	theme: wallSettingFields.theme.default("auto"),
	poweredBy: wallSettingFields.poweredBy.default(true),
	speed: wallSettingFields.speed.default(40),
});

/**
 * 部分更新用：只帶有改的欄位。注意不能用 wallSettingsSchema.partial()——
 * Zod 4 的 partial() 仍會替沒帶的欄位補預設值，等於把其他設定全部重設（2026-12-09 的 bug）。
 */
export const wallSettingsPatchSchema = z.object({
	layout: wallSettingFields.layout.optional(),
	align: wallSettingFields.align.optional(),
	gap: wallSettingFields.gap.optional(),
	height: wallSettingFields.height.optional(),
	theme: wallSettingFields.theme.optional(),
	poweredBy: wallSettingFields.poweredBy.optional(),
	speed: wallSettingFields.speed.optional(),
});
export type WallSettings = z.infer<typeof wallSettingsSchema>;
export const DEFAULT_SETTINGS: WallSettings = wallSettingsSchema.parse({});

export function parseSettings(json: string | null | undefined): WallSettings {
	try {
		const parsed = wallSettingsSchema.safeParse(JSON.parse(json || "{}"));
		return parsed.success ? parsed.data : DEFAULT_SETTINGS;
	} catch {
		return DEFAULT_SETTINGS;
	}
}

export const shieldSchema = z.object({
	source: z.enum(SHIELD_SOURCES),
	params: z
		.object({
			repo: z.string().trim().regex(/^[\w.-]+\/[\w.-]+$/, { message: "INVALID_REPO" }).optional(),
			workflow: z.string().trim().regex(/^[\w.-]+\.ya?ml$/, { message: "INVALID_WORKFLOW" }).optional(),
			branch: z.string().trim().max(100).regex(/^[\w./-]*$/).optional(),
			package: z.string().trim().regex(/^(@[\w.-]+\/)?[\w.-]+$/, { message: "INVALID_PACKAGE" }).optional(),
			period: z.enum(["week", "month", "year"]).optional(),
			url: safeUrl.optional(),
		})
		.default({}),
	label: z.string().trim().max(60).optional(),
	message: z.string().trim().max(80).optional(),
	color: color.optional(),
	labelColor: color.optional(),
	style: z.enum(SHIELD_STYLES).default("flat"),
});
export type ShieldConfig = z.infer<typeof shieldSchema>;

/** 檢查來源需要的參數都有 */
export function shieldMissingParams(shield: ShieldConfig) {
	const required = SHIELD_PARAMS[shield.source].filter((p) => p !== "branch" && p !== "period");
	const missing: string[] = required.filter((p) => !shield.params[p]);
	if (shield.source === "static" && !shield.message) missing.push("message");
	return missing;
}

export const badgeInputSchema = z.discriminatedUnion("kind", [
	z.object({
		kind: z.literal("image"),
		name: z.string().trim().min(1).max(80),
		href: safeUrl,
		imgLight: safeUrl,
		imgDark: safeUrl.optional().nullable(),
		width: z.number().int().min(1).max(2000).optional().nullable(),
		height: z.number().int().min(1).max(1000).optional().nullable(),
		rel: z.enum(["", "nofollow", "sponsored", "ugc"]).optional().nullable(),
		adapt: z.enum(ADAPTS).optional(),
		visible: z.boolean().optional(),
	}),
	z.object({
		kind: z.literal("shield"),
		name: z.string().trim().min(1).max(80),
		href: safeUrl.optional().nullable(),
		rel: z.enum(["", "nofollow", "sponsored", "ugc"]).optional().nullable(),
		shield: shieldSchema,
		visible: z.boolean().optional(),
	}),
	z.object({
		// 目錄站給的純文字連結或自帶樣式的 HTML；伺服器存進資料庫前會再清理一次
		kind: z.literal("html"),
		name: z.string().trim().min(1).max(80),
		html: z.string().trim().min(1).max(16000),
		/** 新增時在瀏覽器量到的原始高度（px），輸出時用來等比例縮放到牆的徽章高度 */
		height: z.number().min(1).max(1000).optional().nullable(),
		visible: z.boolean().optional(),
	}),
]);
export type BadgeInput = z.infer<typeof badgeInputSchema>;

export const wallInputSchema = z.object({
	name: z.string().trim().min(1).max(80),
	siteUrl: safeUrl.optional().nullable().or(z.literal("")),
	settings: wallSettingsPatchSchema.optional(),
});

/** PATCH /api/walls/{id}：每個欄位都可省略，省略的不改 */
export const wallPatchSchema = z.object({
	name: wallInputSchema.shape.name.optional(),
	siteUrl: wallInputSchema.shape.siteUrl,
	settings: wallSettingsPatchSchema.optional(),
});

/** 給前端和嵌入輸出用的徽章 */
export type Badge = {
	id: string;
	kind: "image" | "shield" | "html";
	name: string;
	href: string | null;
	/** html 類：清理過的 HTML */
	html: string | null;
	imgLight: string | null;
	imgDark: string | null;
	width: number | null;
	height: number | null;
	rel: string | null;
	/** 圖片徽章沒有另一種配色時的處理 */
	adapt: Adapt;
	shield: ShieldConfig | null;
	position: number;
	visible: boolean;
	health: "unknown" | "ok" | "broken";
	healthDetail: string | null;
	checkedAt: number | null;
};

export type Wall = {
	id: string;
	name: string;
	siteUrl: string | null;
	settings: WallSettings;
	hidden: boolean;
	createdAt: number;
	updatedAt: number;
};

/**
 * 站台設定：部署者在控制台（管理員）調整，存在 D1 的 site_settings。
 * 只有網址、管理員 Email、密鑰和綁定留在環境變數（啟動和登入前就要知道，或不能放資料庫）。
 */
const siteSettingFields = {
	/** closed：只有管理員和 allowedEmails 能註冊；open：任何人都能註冊 */
	registration: z.enum(["closed", "open"]),
	allowedEmails: z.array(z.string().trim().toLowerCase().email()).max(500),
	/** 新牆預設顯示 Powered by */
	poweredByDefault: z.boolean(),
	/** 所有牆一律顯示 Powered by，使用者不能關（公開站用） */
	poweredByLocked: z.boolean(),
	maxWalls: z.number().int().min(1).max(1000),
	maxBadges: z.number().int().min(1).max(500),
	/** 每面牆每天的嵌入請求計數 */
	stats: z.boolean(),
	/** 每次排程檢查幾個徽章 */
	healthBatch: z.number().int().min(1).max(200),
	/** 徽章失效時寄信通知擁有者（需要寄信綁定） */
	healthEmail: z.boolean(),
};

export const siteSettingsSchema = z.object({
	registration: siteSettingFields.registration.default("closed"),
	allowedEmails: siteSettingFields.allowedEmails.default([]),
	poweredByDefault: siteSettingFields.poweredByDefault.default(true),
	poweredByLocked: siteSettingFields.poweredByLocked.default(false),
	maxWalls: siteSettingFields.maxWalls.default(20),
	maxBadges: siteSettingFields.maxBadges.default(100),
	stats: siteSettingFields.stats.default(true),
	healthBatch: siteSettingFields.healthBatch.default(20),
	healthEmail: siteSettingFields.healthEmail.default(true),
});

/** 部分更新用（理由同 wallSettingsPatchSchema） */
export const siteSettingsPatchSchema = z.object(
	Object.fromEntries(Object.entries(siteSettingFields).map(([k, v]) => [k, v.optional()])) as { [K in keyof typeof siteSettingFields]: z.ZodOptional<(typeof siteSettingFields)[K]> },
);
export type SiteSettings = z.infer<typeof siteSettingsSchema>;
export const DEFAULT_SITE_SETTINGS: SiteSettings = siteSettingsSchema.parse({});

// 編譯期檢查：zod 推導的型別要和 types.ts（SDK 也用）一致，任何一邊改了另一邊沒改就編譯失敗
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
const _settingsMatch: Equal<WallSettings, import("./types").WallSettings> = true;
const _adaptMatch: Equal<Adapt, import("./types").Adapt> = true;
const _badgeFits: Badge extends import("./types").RenderBadge ? true : false = true;
void _settingsMatch;
void _adaptMatch;
void _badgeFits;
