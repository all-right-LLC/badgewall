import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookies, headers } = vi.hoisted(() => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock("next/headers", () => ({ cookies, headers }));
vi.mock("next-intl/server", () => ({ getRequestConfig: (fn: unknown) => fn }));

import getConfig from "@/i18n/request";

const localeFor = async (requested: string | undefined) => (await getConfig({ requestLocale: Promise.resolve(requested) })).locale;

beforeEach(() => {
	cookies.mockReset().mockResolvedValue({ get: () => undefined });
	headers.mockReset().mockResolvedValue(new Headers({ "accept-language": "zh-TW,zh;q=0.9" }));
});

describe("i18n 的語言判斷", () => {
	it("網址是有效語言時直接用", async () => {
		expect(await localeFor("zh-Hans")).toBe("zh-Hans");
		expect(cookies).not.toHaveBeenCalled();
	});

	// 靜態頁在執行時讀 cookie 或標頭會丟例外，404 就變成 500
	it.each(["favicon.ico", "config.json", ".env", "api", "api-docs", "wp-login.php"])("%s 被當成語言代碼時不讀 cookie 和標頭", async (segment) => {
		expect(await localeFor(segment)).toBe("en");
		expect(cookies).not.toHaveBeenCalled();
		expect(headers).not.toHaveBeenCalled();
	});

	it("控制台沒有語言代碼：先看 cookie，再看瀏覽器語言", async () => {
		expect(await localeFor(undefined)).toBe("zh-Hant");
		cookies.mockResolvedValue({ get: () => ({ value: "zh-Hans" }) });
		expect(await localeFor(undefined)).toBe("zh-Hans");
	});
});
