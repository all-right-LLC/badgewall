import { describe, expect, it } from "vitest";
import { DEFAULT_SITE_SETTINGS } from "@/lib/model";
import { parseSiteSettings } from "@/server/site-settings";

describe("parseSiteSettings", () => {
	it("沒有資料時用預設值（關閉註冊、20 面牆、100 個徽章）", () => {
		expect(parseSiteSettings(null)).toEqual(DEFAULT_SITE_SETTINGS);
		expect(DEFAULT_SITE_SETTINGS).toMatchObject({ registration: "closed", maxWalls: 20, maxBadges: 100, poweredByLocked: false });
	});

	it("壞掉的欄位用預設值，其他欄位照用", () => {
		const s = parseSiteSettings(JSON.stringify({ registration: "open", maxWalls: -3, allowedEmails: ["A@Example.com"] }));
		expect(s.registration).toBe("open");
		expect(s.maxWalls).toBe(20);
		expect(s.allowedEmails).toEqual(["a@example.com"]);
	});

	it("不是 JSON 也不會出錯", () => {
		expect(parseSiteSettings("{oops")).toEqual(DEFAULT_SITE_SETTINGS);
	});
});
