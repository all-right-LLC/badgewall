import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { localeUrl } from "@/lib/seo";

const PATHS = ["/", "/docs", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
	return PATHS.flatMap((path) =>
		routing.locales.map((locale) => ({
			url: localeUrl(locale, path),
			changeFrequency: path === "/" ? ("weekly" as const) : ("monthly" as const),
			priority: path === "/" ? 1 : 0.6,
			alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, localeUrl(l, path)])) },
		})),
	);
}
