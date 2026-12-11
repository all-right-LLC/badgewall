import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { routing, type Locale } from "./routing";

/** 從 Accept-Language 挑最接近的語言（控制台用） */
export function pickLocale(accept: string | null): Locale {
	for (const part of (accept ?? "").split(",")) {
		const tag = part.split(";")[0].trim().toLowerCase();
		if (!tag) continue;
		if (tag.startsWith("zh")) return /hant|tw|hk|mo/.test(tag) ? "zh-Hant" : "zh-Hans";
		if (tag.startsWith("en")) return "en";
	}
	return "en";
}

export default getRequestConfig(async ({ requestLocale }) => {
	let locale = await requestLocale;
	if (!hasLocale(routing.locales, locale)) {
		// 控制台（/app）沒有語言前綴：先看 cookie，再看瀏覽器語言
		const cookie = (await cookies()).get("NEXT_LOCALE")?.value;
		locale = hasLocale(routing.locales, cookie) ? cookie : pickLocale((await headers()).get("accept-language"));
	}
	return { locale, messages: (await import(`../../messages/${locale}.json`)).default };
});
