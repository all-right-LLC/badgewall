import { describe, expect, it } from "vitest";
import { classifyPixels } from "@/lib/classify-pixels";

/** 做一張 w×h 的測試圖：bg 是背景（null 透明），中間一塊 fg */
function image(w: number, h: number, bg: number[] | null, fg: number[]) {
	const data: number[] = [];
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const inner = x >= w * 0.2 && x < w * 0.8 && y >= h * 0.3 && y < h * 0.7;
			data.push(...(inner ? [...fg, 255] : bg ? [...bg, 255] : [0, 0, 0, 0]));
		}
	return data;
}

describe("classifyPixels", () => {
	it("透明底黑字（像 ShowMySites）→ 深色模式反轉", () => {
		expect(classifyPixels(image(100, 20, null, [20, 20, 20]), 100, 20)).toBe("invert-dark");
	});
	it("透明底白字 → 淺色模式反轉", () => {
		expect(classifyPixels(image(100, 20, null, [250, 250, 250]), 100, 20)).toBe("invert-light");
	});
	it("自帶深色背景（像 DailyPings）→ 不處理", () => {
		expect(classifyPixels(image(100, 20, [10, 10, 10], [200, 255, 0]), 100, 20)).toBe("none");
	});
	it("自帶白色背景 → 不處理", () => {
		expect(classifyPixels(image(100, 20, [255, 255, 255], [20, 20, 20]), 100, 20)).toBe("none");
	});
	it("透明底彩色內容 → 不處理", () => {
		expect(classifyPixels(image(100, 20, null, [230, 80, 60]), 100, 20)).toBe("none");
	});
});
