import { describe, expect, it } from "vitest";
import { renderWallHtml, renderWallMarkdown, wallJson } from "@/lib/render-wall";
import { DEFAULT_SETTINGS, type Badge } from "@/lib/model";

const badge = (over: Partial<Badge>): Badge => ({
	id: "b1",
	kind: "image",
	name: "Alpha",
	href: "https://a.example/p",
	imgLight: "https://a.example/l.svg",
	imgDark: "https://a.example/d.svg",
	width: 250,
	height: 54,
	rel: null,
	adapt: "none",
	html: null,
	shield: null,
	position: 0,
	visible: true,
	health: "ok",
	healthDetail: null,
	checkedAt: null,
	...over,
});

const wall = (badges: Badge[], settings = DEFAULT_SETTINGS) => ({ id: "wall123456", name: "W", settings, badges, appUrl: "https://badgewall.dev", poweredBy: true });

describe("renderWallHtml", () => {
	it("輸出 dofollow 連結、深色版 picture、隱藏的不輸出", () => {
		const html = renderWallHtml(wall([badge({}), badge({ id: "b2", name: "Hidden", visible: false })]));
		expect(html).toContain('href="https://a.example/p"');
		expect(html).toContain('rel="noopener"');
		expect(html).toContain("prefers-color-scheme: dark");
		expect(html).not.toContain("Hidden");
		expect(html).toContain('rel="nofollow noopener">Powered by Badgewall');
		expect(html).not.toMatch(/<script/i);
	});

	it("跳脫使用者輸入", () => {
		const html = renderWallHtml(wall([badge({ name: '"><script>alert(1)</script>' })]));
		expect(html).not.toContain("<script>alert");
	});

	it("shields 徽章用 /b/ 網址、nofollow 照設定", () => {
		const html = renderWallHtml(wall([badge({ kind: "shield", id: "s1", imgLight: null, imgDark: null, rel: "nofollow" })]));
		expect(html).toContain("https://badgewall.dev/b/s1.svg");
		expect(html).toContain('rel="noopener nofollow"');
	});

	it("跑馬燈有減少動態的替代", () => {
		const html = renderWallHtml(wall([badge({})], { ...DEFAULT_SETTINGS, layout: "marquee" }));
		expect(html).toContain("prefers-reduced-motion");
		expect(html).toContain('aria-hidden="true"');
	});

	it("Markdown 和 JSON", () => {
		expect(renderWallMarkdown(wall([badge({})]))).toBe("[![Alpha](https://a.example/l.svg)](https://a.example/p)");
		const json = wallJson(wall([badge({})]));
		expect(json.badges[0]).toMatchObject({ name: "Alpha", rel: "noopener", image: { light: "https://a.example/l.svg" } });
	});
});

describe("HTML 徽章", () => {
	const html = badge({ id: "h1", kind: "html", name: "ShowMySites", href: "https://www.showmysites.com", imgLight: null, imgDark: null, html: '<a href="https://www.showmysites.com" target="_blank" rel="noopener">ShowMySites</a>' });

	it("HTML 嵌入照原樣輸出", () => {
		expect(renderWallHtml(wall([html]))).toContain('<a href="https://www.showmysites.com" target="_blank" rel="noopener">ShowMySites</a>');
	});

	it("就算資料庫被改過，輸出前也會再清理", () => {
		const evil = badge({ ...html, html: '<a href="https://a.example" onclick="alert(1)">x</a><script>alert(2)</script>' });
		const out = renderWallHtml(wall([evil]));
		expect(out).not.toContain("onclick");
		expect(out).not.toContain("<script>alert");
	});

	it("跑馬燈的複本不能被 Tab 鍵選到", () => {
		const out = renderWallHtml(wall([html], { ...DEFAULT_SETTINGS, layout: "marquee" }));
		expect(out).toContain('<a tabindex="-1" href="https://www.showmysites.com"');
	});

	it("README 變成文字連結，JSON 附上 HTML", () => {
		expect(renderWallMarkdown(wall([html]))).toBe("[ShowMySites](https://www.showmysites.com)");
		expect(wallJson(wall([html])).badges[0]).toMatchObject({ kind: "html", image: null, text: "ShowMySites" });
	});
});

describe("統一高度", () => {
	const at = (height: number) => ({ ...DEFAULT_SETTINGS, height });

	it("圖片和 shields 都用牆的高度，寬度自適應", () => {
		const out = renderWallHtml(wall([badge({}), badge({ id: "s1", kind: "shield", imgLight: null, imgDark: null })], at(40)));
		expect(out.match(/height:40px;width:auto/g)).toHaveLength(2);
	});

	it("自帶樣式的 HTML 徽章用原始高度等比例縮放", () => {
		const html = badge({ id: "h1", kind: "html", imgLight: null, imgDark: null, height: 40, html: '<a href="https://a.example" style="display:inline-flex;padding:8px">x</a>' });
		expect(renderWallHtml(wall([html], at(54)))).toContain('style="zoom:1.35"');
		// 沒量到原始高度時不縮放
		expect(renderWallHtml(wall([{ ...html, height: null }], at(54)))).not.toContain("zoom:");
	});

	it("純文字連結做成同高的膠囊，不縮放文字", () => {
		const text = badge({ id: "t1", kind: "html", imgLight: null, imgDark: null, html: '<a href="https://a.example" target="_blank" rel="noopener">ShowMySites</a>' });
		const out = renderWallHtml(wall([text], at(54)));
		expect(out).toContain(`class="bw-wall123456-l"`);
		expect(out).toContain("-l a{display:inline-flex;align-items:center;box-sizing:border-box;height:54px");
		expect(out).not.toContain("zoom:");
	});

	it("高度設成 0 時都維持原始尺寸", () => {
		const out = renderWallHtml(wall([badge({})], at(0)));
		expect(out).not.toContain("height:0px");
		expect(out).not.toContain("object-fit");
	});
});

describe("class 不能撞名", () => {
	it("跑馬燈裡的徽章不會套到文字連結膠囊的樣式", () => {
		const text = badge({ id: "t1", kind: "html", imgLight: null, imgDark: null, html: '<a href="https://a.example">A</a>' });
		const out = renderWallHtml(wall([badge({}), text], { ...DEFAULT_SETTINGS, layout: "marquee" }));
		// 膠囊樣式只能作用在 -l 底下
		const pill = out.match(/\.(bw-wall123456-[a-z]) a\{display:inline-flex;align-items:center;box-sizing:border-box/);
		expect(pill?.[1]).toBe("bw-wall123456-l");
		expect(out).toContain('class="bw-wall123456-t"');
		expect(out).not.toMatch(/\.bw-wall123456-t a\{/);
	});
});

describe("補上缺少的深淺色", () => {
	const at = (theme: "auto" | "light" | "dark") => ({ ...DEFAULT_SETTINGS, theme });
	const lightOnly = badge({ imgDark: null, adapt: "invert-dark" });

	it("跟著訪客：深色模式才反轉", () => {
		const out = renderWallHtml(wall([lightOnly], at("auto")));
		expect(out).toContain('class="bw-wall123456-vd"');
		expect(out).toContain("@media (prefers-color-scheme:dark){.bw-wall123456-vd{filter:invert(1) hue-rotate(180deg)}}");
	});

	it("固定深色：一律反轉；固定淺色：不反轉", () => {
		expect(renderWallHtml(wall([lightOnly], at("dark")))).toContain('class="bw-wall123456-f"');
		expect(renderWallHtml(wall([lightOnly], at("light")))).not.toMatch(/<img[^>]*class=/);
	});

	it("有深色圖片時用深色圖，不反轉", () => {
		const both = badge({ adapt: "invert-dark" });
		expect(renderWallHtml(wall([both], at("auto")))).not.toMatch(/<img[^>]*class=/);
	});

	it("JSON 告訴自己渲染的人要怎麼補", () => {
		expect(wallJson(wall([lightOnly])).badges[0].image).toMatchObject({ dark: null, adapt: "invert-dark" });
	});
});
