import { beforeEach, describe, expect, it } from "vitest";
import { BadgewallError, clearCache, getWall, getWallHtml, renderWall, validateWall, verifySignature } from "../src/index";
import { badge, fakeFetch, server, signer, wall } from "./helpers";

beforeEach(() => clearCache());

const WALL = wall([
	badge({}),
	badge({ id: "b2", name: "Dark", imgDark: "https://a.example/d.svg", rel: "nofollow" }),
	badge({ id: "b3", name: "Flip", adapt: "invert-dark" }),
	badge({ id: "s1", kind: "shield", imgLight: null, width: null, height: null }),
	badge({ id: "h1", kind: "html", imgLight: null, height: 44, html: '<a href="https://l.example" style="display:inline-flex;padding:8px">Launched</a>' }),
	badge({ id: "t1", kind: "html", imgLight: null, html: '<a href="https://t.example">Text</a>' }),
]);

describe("renderWall", () => {
	it("和伺服器的 /w/{id}.html 輸出完全相同", () => {
		const data = JSON.parse(server.json(WALL));
		expect(renderWall(data)).toBe(server.html(WALL));
	});
	it("各種配色、版面也一樣", () => {
		for (const theme of ["light", "dark"] as const)
			for (const layout of ["grid", "marquee"] as const) {
				const w = wall(WALL.badges, { settings: { ...WALL.settings, theme, layout } });
				expect(renderWall(JSON.parse(server.json(w)))).toBe(server.html(w));
			}
	});
	it("沒有 Powered by 時也一樣", () => {
		const w = wall(WALL.badges, { poweredBy: false });
		expect(renderWall(JSON.parse(server.json(w)))).toBe(server.html(w));
	});
});

describe("getWall", () => {
	it("抓對的網址（baseUrl、theme）", async () => {
		const f = fakeFetch(() => new Response(server.json(WALL)));
		await getWall("wall123456", { fetch: f.fetch, baseUrl: "https://bw.example.com/", theme: "dark" });
		expect(f.calls).toEqual(["https://bw.example.com/w/wall123456.json?theme=dark"]);
	});

	it("有設公鑰時驗證簽章：對的通過、竄改的拒絕", async () => {
		const k = await signer();
		const body = server.json(WALL);
		const good = fakeFetch(async () => new Response(body, { headers: { "badgewall-signature": await k.sign(body) } }));
		await expect(getWall("wall123456", { fetch: good.fetch, publicKey: k.publicKey })).resolves.toMatchObject({ id: "wall123456" });
		clearCache();
		const tampered = body.replace("a.example/p", "evil.example/p");
		const bad = fakeFetch(async () => new Response(tampered, { headers: { "badgewall-signature": await k.sign(body) } }));
		await expect(getWall("wall123456", { fetch: bad.fetch, publicKey: k.publicKey })).rejects.toMatchObject({ code: "SIGNATURE" });
		clearCache();
		const unsigned = fakeFetch(() => new Response(body));
		await expect(getWall("wall123456", { fetch: unsigned.fetch, publicKey: k.publicKey })).rejects.toMatchObject({ code: "SIGNATURE" });
	});

	it("快取：期限內不重抓；抓失敗時沿用上一份", async () => {
		let fail = false;
		const f = fakeFetch(() => (fail ? new Response("down", { status: 503 }) : new Response(server.json(WALL))));
		await getWall("wall123456", { fetch: f.fetch });
		await getWall("wall123456", { fetch: f.fetch });
		expect(f.calls).toHaveLength(1);
		fail = true;
		const stale = await getWall("wall123456", { fetch: f.fetch, cacheSeconds: 0 });
		expect(stale.id).toBe("wall123456");
		expect(f.calls).toHaveLength(2);
	});

	it("錯誤種類", async () => {
		await expect(getWall("bad id!")).rejects.toMatchObject({ code: "INVALID" });
		await expect(getWall("wall123456", { fetch: fakeFetch(() => new Response("", { status: 404 })).fetch })).rejects.toMatchObject({ code: "NOT_FOUND" });
		await expect(getWall("wall123456", { fetch: fakeFetch(() => new Response("{oops")).fetch })).rejects.toBeInstanceOf(BadgewallError);
		const throwing = (async () => {
			throw new Error("offline");
		}) as unknown as typeof fetch;
		await expect(getWall("wall123456", { fetch: throwing })).rejects.toMatchObject({ code: "NETWORK" });
	});

	it("getWallHtml 失敗時回傳空字串，不讓頁面壞掉", async () => {
		let seen: unknown;
		const html = await getWallHtml("wall123456", { fetch: fakeFetch(() => new Response("", { status: 500 })).fetch, onError: (e) => (seen = e) });
		expect(html).toBe("");
		expect(seen).toBeInstanceOf(BadgewallError);
	});
});

describe("validateWall", () => {
	const data = () => JSON.parse(server.json(WALL));
	it("連結或圖片不是 https 就整面牆不用", () => {
		const d1 = data();
		d1.badges[0].href = "javascript:alert(1)";
		expect(() => validateWall(d1)).toThrow(/Unsafe link/);
		const d2 = data();
		d2.badges[0].image.light = "http://a.example/x.png";
		expect(() => validateWall(d2)).toThrow(/Unsafe image/);
	});
	it("HTML 徽章輸出前會再清理一次", () => {
		const d = data();
		d.badges[4].html = '<a href="https://l.example" onclick="alert(1)">x</a><script>alert(2)</script>';
		const out = renderWall(validateWall(d));
		expect(out).not.toContain("onclick");
		expect(out).not.toContain("<script>alert");
	});
});

describe("verifySignature", () => {
	it("標頭格式錯誤時回傳 false，不丟錯", async () => {
		const k = await signer();
		expect(await verifySignature("x", null, k.publicKey)).toBe(false);
		expect(await verifySignature("x", "ed25519=bad!!", k.publicKey)).toBe(false);
		expect(await verifySignature("x", await k.sign("x"), "notakey")).toBe(false);
	});
});
