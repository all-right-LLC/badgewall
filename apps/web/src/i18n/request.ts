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
	const requested = await requestLocale;
	let locale: Locale;
	if (hasLocale(routing.locales, requested)) {
		locale = requested;
	} else if (requested) {
		// 沒經過 proxy 的網址（/config.json、/api-docs 等）會被當成語言代碼，接著由 [locale]/layout 回 404。
		// 這裡不能讀 cookie：那些頁面是靜態產生的，執行時讀 cookie 會丟例外變成 500。
		locale = routing.defaultLocale;
	} else {
		// 控制台（/app）沒有語言前綴：先看 cookie，再看瀏覽器語言
		const cookie = (await cookies()).get("NEXT_LOCALE")?.value;
		locale = hasLocale(routing.locales, cookie) ? cookie : pickLocale((await headers()).get("accept-language"));
	}
	return { locale, messages: (await import(`../../messages/${locale}.json`)).default };
});
