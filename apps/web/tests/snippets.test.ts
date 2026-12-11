import { describe, expect, it } from "vitest";
import { snippets } from "@/lib/snippets";

describe("snippets", () => {
	it("沒選配色時網址不帶參數", () => {
		const s = snippets("https://badgewall.dev", "abc12345");
		expect(s.htmlUrl).toBe("https://badgewall.dev/w/abc12345.html");
		expect(s.script).toContain('src="https://badgewall.dev/w/abc12345.js"');
	});
	it("選了配色後所有範例都帶 ?theme=", () => {
		const s = snippets("https://badgewall.dev", "abc12345", null, "dark");
		for (const code of [s.next, s.astro, s.php, s.wordpress, s.node, s.python, s.script, s.json]) expect(code).toContain("?theme=dark");
		expect(s.svgUrl).toBe("https://badgewall.dev/w/abc12345.svg?theme=dark");
	});
	it("合成 SVG 沒辦法跟著訪客，auto 和 light 都不加參數", () => {
		expect(snippets("https://x.dev", "abc12345", null, "auto").svgUrl).toBe("https://x.dev/w/abc12345.svg");
	});
});

describe("sdkSnippets", () => {
	it("公開站不帶 baseUrl；自架的帶", async () => {
		const { sdkSnippets } = await import("@/lib/snippets");
		expect(sdkSnippets("https://badgewall.dev", "abc12345").react).toContain('<Badgewall id="abc12345" />');
		const self = sdkSnippets("https://badges.example.com", "abc12345", "dark");
		expect(self.react).toContain('baseUrl="https://badges.example.com"');
		expect(self.cli).toContain("--theme dark --base-url https://badges.example.com");
		expect(self.svelte).toContain('getWallHtml("abc12345", { theme: "dark", baseUrl: "https://badges.example.com" })');
	});
});
