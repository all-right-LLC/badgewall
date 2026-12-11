import { describe, expect, it } from "vitest";
import { parseEmbed } from "@/lib/parse-embed";

describe("parseEmbed", () => {
	it("讀出 <a><img> 的連結、圖片、寬高和 rel", () => {
		const [b] = parseEmbed('<a href="https://fazier.com/launches/x" target="_blank" rel="noopener nofollow"><img src="https://fazier.com/api/v1/public/badges/launch_badges.svg?x=1&amp;y=2" width="250" height="54" alt="Fazier badge" /></a>');
		expect(b).toMatchObject({ href: "https://fazier.com/launches/x", imgLight: "https://fazier.com/api/v1/public/badges/launch_badges.svg?x=1&y=2", width: 250, height: 54, rel: "nofollow", name: "Fazier" });
	});

	it("<picture> 的深色版", () => {
		const [b] = parseEmbed('<a href="https://a.example/p"><picture><source media="(prefers-color-scheme: dark)" srcset="https://a.example/dark.svg 1x"><img src="https://a.example/light.svg" alt="Featured on Alpha"></picture></a>');
		expect(b).toMatchObject({ imgLight: "https://a.example/light.svg", imgDark: "https://a.example/dark.svg", name: "Alpha" });
	});

	it("style 裡的寬高", () => {
		const [b] = parseEmbed(`<a href="https://a.example"><img src="https://a.example/b.png" style="width: 200px; height: 43px;" alt="x"></a>`);
		expect(b).toMatchObject({ width: 200, height: 43 });
	});

	it("Markdown 和 HTML 混在一起", () => {
		const list = parseEmbed('<a href="https://a.example"><img src="https://a.example/a.svg" alt="A"></a>\n[![Listed on Demo](https://b.example/b.svg)](https://b.example/p)\n![solo](https://c.example/c.svg)');
		expect(list.map((b) => b.imgLight)).toEqual(["https://a.example/a.svg", "https://b.example/b.svg", "https://c.example/c.svg"]);
		expect(list[1]).toMatchObject({ href: "https://b.example/p", name: "Demo" });
		expect(list[2].href).toBeNull();
	});

	it("一次多個 HTML 徽章，沒被 <a> 包住的圖片也算", () => {
		const list = parseEmbed('<a href="https://a.example"><img src="https://a.example/1.svg"></a><a href="https://b.example"><img src="https://b.example/2.svg"></a><img src="//c.example/3.svg">');
		expect(list).toHaveLength(3);
		expect(list[2].imgLight).toBe("https://c.example/3.svg");
	});

	it("單純的圖片網址", () => {
		expect(parseEmbed("https://a.example/x.svg\nhttps://b.example/y.png")).toHaveLength(2);
		expect(parseEmbed("   ")).toEqual([]);
	});
});

describe("parseEmbed：TechKit 實際拿到的三家目錄站", () => {
	it("ShowMySites：純文字連結 → HTML 徽章", () => {
		const [b] = parseEmbed('<a href="https://www.showmysites.com" target="_blank" rel="noopener">ShowMySites</a>');
		expect(b).toMatchObject({ kind: "html", name: "ShowMySites", href: "https://www.showmysites.com" });
		expect(b.html).toBe('<a href="https://www.showmysites.com" target="_blank" rel="noopener">ShowMySites</a>');
	});

	it("DailyPings：一般圖片徽章", () => {
		const [b] = parseEmbed(`<a href="https://dailypings.com/p/techkit-job-photo-timestamp" target="_blank" rel="noopener" title="Featured on DailyPings">
  <img src="https://dailypings.com/badge.svg" alt="Featured on DailyPings" width="179" height="32" />
</a>`);
		expect(b).toMatchObject({ kind: "image", name: "DailyPings", href: "https://dailypings.com/p/techkit-job-photo-timestamp", imgLight: "https://dailypings.com/badge.svg", width: 179, height: 32 });
	});

	it("launched.tools：自帶樣式和 SVG → HTML 徽章", () => {
		const list = parseEmbed(`<a href="https://launched.tools/tools/techkit-job-photo-timestamp" target="_blank" rel="noopener" style="display:inline-flex;gap:8px;background:#15170F">
  <span style="width:22px;height:22px;background:#C6F94E"><svg width="13" height="13" viewBox="128 120 264 264"><path d="M214 120 L392 120 L392 298 Z" fill="#15170F"></path></svg></span>
  <span style="display:flex;flex-direction:column"><span style="font-weight:700">Featured on launched.tools</span><span>REVIEWED ✓</span></span>
</a>`);
		expect(list).toHaveLength(1);
		expect(list[0]).toMatchObject({ kind: "html", name: "launched.tools", href: "https://launched.tools/tools/techkit-job-photo-timestamp" });
		expect(list[0].html).toContain("<svg");
	});

	it("三段一起貼，各自分開", () => {
		const list = parseEmbed('<a href="https://www.showmysites.com">ShowMySites</a>\n<a href="https://dailypings.com/p/x"><img src="https://dailypings.com/badge.svg"></a>');
		expect(list.map((b) => b.kind)).toEqual(["html", "image"]);
	});
});
