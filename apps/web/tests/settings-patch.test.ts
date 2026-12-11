import { describe, expect, it } from "vitest";
import { siteSettingsPatchSchema, wallPatchSchema } from "@/lib/model";

// 2026-12-09 的 bug：部分更新時沒帶的欄位被補上預設值，改對齊就把版面重設成 row
describe("部分更新不能補預設值", () => {
	it("只改對齊時只帶對齊", () => {
		expect(wallPatchSchema.parse({ settings: { align: "start" } })).toEqual({ settings: { align: "start" } });
	});
	it("只改名稱時不帶設定", () => {
		expect(wallPatchSchema.parse({ name: "x" })).toEqual({ name: "x" });
	});
	it("站台設定也一樣", () => {
		expect(siteSettingsPatchSchema.parse({ maxWalls: 5 })).toEqual({ maxWalls: 5 });
	});
	it("仍會驗證值", () => {
		expect(wallPatchSchema.safeParse({ settings: { layout: "circle" } }).success).toBe(false);
	});
});
