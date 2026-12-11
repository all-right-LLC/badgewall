import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFile, rm, writeFile } from "node:fs/promises";
import { renderToStaticMarkup } from "react-dom/server";
import { createSSRApp, h, Suspense } from "vue";
import { renderToString as vueRender } from "@vue/server-renderer";
import { compile } from "svelte/compiler";
import { render as svelteRender } from "svelte/server";
import { clearCache, getWallHtml } from "../src/index";
import { Badgewall as ReactBadgewall } from "../src/react";
import { Badgewall as VueBadgewall } from "../src/vue";
import { badge, server, wall } from "./helpers";

const WALL = wall([badge({}), badge({ id: "h1", kind: "html", imgLight: null, html: '<a href="https://t.example">Text</a>' })]);
const EXPECTED = server.html(WALL);

beforeEach(() => {
	clearCache();
	vi.stubGlobal("fetch", async () => new Response(server.json(WALL)));
});
afterEach(() => vi.unstubAllGlobals());

describe("React／Next.js", () => {
	it("伺服器元件輸出牆的 HTML", async () => {
		const el = await ReactBadgewall({ id: "wall123456", className: "footer-badges" });
		expect(renderToStaticMarkup(el!)).toBe(`<div class="footer-badges">${EXPECTED}</div>`);
	});
	it("失敗時什麼都不輸出", async () => {
		vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));
		expect(await ReactBadgewall({ id: "wall123456" })).toBeNull();
	});
});

describe("Vue／Nuxt", () => {
	it("SSR 時（包在 Suspense 裡）輸出牆的 HTML", async () => {
		const app = createSSRApp({ render: () => h(Suspense, null, { default: () => h(VueBadgewall, { id: "wall123456", theme: "dark" }) }) });
		const out = await vueRender(app);
		expect(out).toContain('data-badgewall="wall123456"');
		expect(out).toContain('href="https://t.example"');
	});
});

describe("Svelte／SvelteKit", () => {
	it("元件把 load 抓好的 HTML 原樣輸出", async () => {
		const source = await readFile(new URL("../src/svelte/Badgewall.svelte", import.meta.url), "utf8");
		const { js } = compile(source, { generate: "server", filename: "Badgewall.svelte" });
		// 寫進套件目錄裡，編譯結果 import 的 svelte/internal 才找得到
		const file = new URL("./.svelte-out.js", import.meta.url);
		await writeFile(file, js.code);
		const mod = await import(/* @vite-ignore */ file.href);
		await rm(file);
		const html = await getWallHtml("wall123456");
		const { body } = svelteRender(mod.default, { props: { html, class: "b" } });
		expect(body).toContain(EXPECTED);
		expect(body).toContain('class="b"');
	});
});

describe("Astro", () => {
	it("元件檔語法正確、用的是公開的 API", async () => {
		const source = await readFile(new URL("../src/astro/Badgewall.astro", import.meta.url), "utf8");
		expect(source).toContain('import { getWallHtml } from "badgewall"');
		expect(source).toContain("set:html={html}");
	});
});
