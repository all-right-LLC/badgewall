import { DEFAULT_SITE_SETTINGS, siteSettingsSchema, type SiteSettings } from "@/lib/model";
import type { Env } from "./env";

/**
 * 站台設定的讀寫。每個 isolate 快取 30 秒，避免每個嵌入請求都查一次資料庫；
 * 存檔後同一個 isolate 立刻生效，其他 isolate 最多 30 秒後跟上。
 */
const TTL = 30_000;
let cached: { db: D1Database; at: number; value: SiteSettings } | null = null;

export function parseSiteSettings(json: string | null | undefined): SiteSettings {
	if (!json) return DEFAULT_SITE_SETTINGS;
	try {
		const raw = JSON.parse(json);
		// 欄位各自驗證：舊資料少了新欄位或某欄壞掉時，其他欄位照用
		const parsed = siteSettingsSchema.safeParse(raw);
		if (parsed.success) return parsed.data;
		const out: Record<string, unknown> = { ...DEFAULT_SITE_SETTINGS };
		for (const [key, field] of Object.entries(siteSettingsSchema.shape)) {
			const r = field.safeParse(raw?.[key]);
			if (r.success) out[key] = r.data;
		}
		return out as SiteSettings;
	} catch {
		return DEFAULT_SITE_SETTINGS;
	}
}

export async function getSiteSettings(env: Env): Promise<SiteSettings> {
	if (cached && cached.db === env.DB && Date.now() - cached.at < TTL) return cached.value;
	let value = DEFAULT_SITE_SETTINGS;
	try {
		const row = await env.DB.prepare("SELECT data FROM site_settings WHERE id = 1").first<{ data: string }>();
		value = parseSiteSettings(row?.data);
	} catch (e) {
		// 還沒跑遷移時先用預設值，不讓整站掛掉
		console.error("site_settings unavailable", e);
	}
	cached = { db: env.DB, at: Date.now(), value };
	return value;
}

export async function saveSiteSettings(env: Env, patch: Partial<SiteSettings>) {
	const next = siteSettingsSchema.parse({ ...(await getSiteSettings(env)), ...patch });
	await env.DB.prepare("INSERT INTO site_settings (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at")
		.bind(JSON.stringify(next), Date.now())
		.run();
	cached = { db: env.DB, at: Date.now(), value: next };
	return next;
}
