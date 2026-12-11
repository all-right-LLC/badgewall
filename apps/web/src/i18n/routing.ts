import { defineRouting } from "next-intl/routing";

export const locales = ["en", "zh-Hant", "zh-Hans"] as const;
export type Locale = (typeof locales)[number];

/** 落地頁和文件走語言前綴（英文不加前綴）；控制台 /app 不加前綴，用 cookie 記語言 */
export const routing = defineRouting({
	locales,
	defaultLocale: "en",
	localePrefix: "as-needed",
	localeCookie: { name: "NEXT_LOCALE", maxAge: 60 * 60 * 24 * 365 },
});

export const localeNames: Record<Locale, string> = { en: "English", "zh-Hant": "繁體中文", "zh-Hans": "简体中文" };
