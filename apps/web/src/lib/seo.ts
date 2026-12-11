import type { Metadata } from "next";
import { site } from "@/config/site";
import { routing } from "@/i18n/routing";

/** 某語言某路徑的完整網址（英文不加前綴） */
export function localeUrl(locale: string, path: string) {
	const p = path === "/" ? "" : path;
	return `${site.url}${locale === routing.defaultLocale ? "" : `/${locale}`}${p}` || site.url;
}

/** 每頁的 canonical 和 hreflang */
export function pageMetadata({ locale, path, title, description, absoluteTitle }: { locale: string; path: string; title: string; description: string; absoluteTitle?: boolean }): Metadata {
	const languages: Record<string, string> = Object.fromEntries(routing.locales.map((l) => [l, localeUrl(l, path)]));
	languages["x-default"] = localeUrl(routing.defaultLocale, path);
	return {
		title: absoluteTitle ? { absolute: title } : title,
		description,
		alternates: { canonical: localeUrl(locale, path), languages },
		// 各頁覆寫 openGraph 時要再帶一次分享圖，否則會被整個蓋掉
		openGraph: { title, description, url: localeUrl(locale, path), locale, images: [{ url: "/og.png", width: 1200, height: 630 }] },
	};
}
