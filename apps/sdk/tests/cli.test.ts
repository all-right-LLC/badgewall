import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clearCache } from "../src/index";
import { injectHtml, parseArgs, run } from "../src/cli";
import { badge, server, wall } from "./helpers";

const WALL = wall([badge({})]);

function io() {
	const out: string[] = [];
	const err: string[] = [];
	return { io: { stdout: (s: string) => void out.push(s), stderr: (s: string) => void err.push(s) }, out, err };
}

beforeEach(() => {
	clearCache();
	vi.stubGlobal("fetch", async () => new Response(server.json(WALL)));
});
afterEach(() => vi.unstubAllGlobals());

describe("parseArgs", () => {
	it("讀參數", () => {
		expect(parseArgs(["fetch", "wall123456", "--theme", "dark", "--inject", "a.html", "b.html", "--out", "x.html"])).toMatchObject({ id: "wall123456", theme: "dark", inject: ["a.html", "b.html"], out: "x.html" });
		expect(() => parseArgs(["fetch", "x", "--theme", "blue"])).toThrow(/Invalid --theme/);
		expect(() => parseArgs(["fetch", "x", "--nope"])).toThrow(/Unknown option/);
	});
});

describe("injectHtml", () => {
	it("取代標記之間的內容；帶 ID 的標記只換對應的牆", () => {
		const src = "<footer><!-- badgewall:start -->old<!-- badgewall:end --></footer><!-- badgewall:start otherwall99 -->keep<!-- badgewall:end -->";
		const { output, count } = injectHtml(src, "wall123456", "<b>new</b>");
		expect(count).toBe(1);
		expect(output).toContain("<!-- badgewall:start -->\n<b>new</b>\n<!-- badgewall:end -->");
		expect(output).toContain("keep");
	});
});

describe("run", () => {
	it("印到標準輸出", async () => {
		const t = io();
		expect(await run(["fetch", "wall123456"], t.io)).toBe(0);
		expect(t.out.join("")).toBe(`${server.html(WALL)}\n`);
	});

	it("--inject 寫進 HTML 檔；--out 寫成片段", async () => {
		const dir = await mkdtemp(join(tmpdir(), "bw-"));
		const page = join(dir, "index.html");
		await writeFile(page, "<footer><!-- badgewall:start --><!-- badgewall:end --></footer>");
		const t = io();
		expect(await run(["fetch", "wall123456", "--inject", page, "--out", join(dir, "badges.html")], t.io)).toBe(0);
		expect(await readFile(page, "utf8")).toContain(server.html(WALL));
		expect(await readFile(join(dir, "badges.html"), "utf8")).toBe(`${server.html(WALL)}\n`);
	});

	it("失敗時結束碼 1，而且不改動檔案", async () => {
		const dir = await mkdtemp(join(tmpdir(), "bw-"));
		const page = join(dir, "index.html");
		const original = "<footer><!-- badgewall:start -->previous<!-- badgewall:end --></footer>";
		await writeFile(page, original);
		vi.stubGlobal("fetch", async () => new Response("", { status: 503 }));
		const t = io();
		expect(await run(["fetch", "wall123456", "--inject", page], t.io)).toBe(1);
		expect(await readFile(page, "utf8")).toBe(original);
		expect(t.err.join("")).toMatch(/No files were changed/);
	});

	it("找不到標記時不寫任何檔案", async () => {
		const dir = await mkdtemp(join(tmpdir(), "bw-"));
		const page = join(dir, "index.html");
		await writeFile(page, "<footer></footer>");
		const t = io();
		expect(await run(["fetch", "wall123456", "--inject", page, "--out", join(dir, "b.html")], t.io)).toBe(1);
		await expect(readFile(join(dir, "b.html"), "utf8")).rejects.toThrow();
	});
});

describe("--version", () => {
	it("印出版本", async () => {
		const t = io();
		expect(await run(["--version"], t.io)).toBe(0);
		expect(t.out.join("").trim()).toMatch(/^(dev|\d+\.\d+\.\d+)$/);
	});
});
