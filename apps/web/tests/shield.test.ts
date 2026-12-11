import { describe, expect, it } from "vitest";
import { normalizeColor, renderShield, textWidth } from "@/lib/shield-svg";
import { parseStaticBadge } from "@/server/embed/handler";
import { publicShieldPath } from "@/lib/shield-url";
import { isSafeUrl, shieldSchema } from "@/lib/model";

describe("shield", () => {
	it("Verdana 字寬接近 shields.io（build 約 29px）", () => {
		expect(Math.round(textWidth("build"))).toBeGreaterThanOrEqual(27);
		expect(Math.round(textWidth("build"))).toBeLessThanOrEqual(31);
	});

	it("產生合法的 SVG 並跳脫文字", () => {
		const r = renderShield({ label: "a<b", message: "x&y", color: "green" });
		expect(r.svg).toContain("a&lt;b");
		expect(r.svg).toContain("x&amp;y");
		expect(r.svg).not.toContain("<script");
		expect(r.height).toBe(20);
		expect(renderShield({ message: "v1", style: "for-the-badge" }).height).toBe(28);
	});

	it("顏色名稱和十六進位", () => {
		expect(normalizeColor("brightgreen", "#000")).toBe("#4c1");
		expect(normalizeColor("ff0000", "#000")).toBe("#ff0000");
		expect(normalizeColor("javascript:", "#000")).toBe("#000");
	});

	it("shields.io 靜態徽章網址格式", () => {
		expect(parseStaticBadge("build-passing-brightgreen")).toEqual({ label: "build", message: "passing", color: "brightgreen" });
		expect(parseStaticBadge("just_text-blue")).toEqual({ label: "", message: "just text", color: "blue" });
		expect(parseStaticBadge("a--b-c__d-red")).toEqual({ label: "a-b", message: "c_d", color: "red" });
	});

	it("設定轉成公開網址，可以再被解析回來", () => {
		const s = shieldSchema.parse({ source: "static", label: "my-lib", message: "1.0 beta", color: "blue" });
		const path = publicShieldPath(s)!;
		const spec = decodeURIComponent(path.replace(/^\/badge\//, "").replace(/\.svg$/, ""));
		expect(parseStaticBadge(spec)).toEqual({ label: "my-lib", message: "1.0 beta", color: "blue" });
		expect(publicShieldPath(shieldSchema.parse({ source: "npm-downloads", params: { package: "@scope/pkg", period: "week" } }))).toBe("/badge/npm/dw/@scope/pkg.svg");
	});
});

describe("isSafeUrl", () => {
	it("只接受公開的 https 網址", () => {
		expect(isSafeUrl("https://fazier.com/x")).toBe(true);
		expect(isSafeUrl("http://fazier.com/x")).toBe(false);
		expect(isSafeUrl("javascript:alert(1)")).toBe(false);
		expect(isSafeUrl("https://user:pw@a.com")).toBe(false);
		expect(isSafeUrl("https://127.0.0.1/x")).toBe(false);
		expect(isSafeUrl("https://localhost/x")).toBe(false);
	});
});
