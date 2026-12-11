import { describe, expect, it } from "vitest";
import { firstHref, sanitizeHtml, sanitizeStyle, textContent } from "@/lib/sanitize-html";

const LAUNCHED = `<a href="https://launched.tools/tools/techkit-job-photo-timestamp" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:8px;background:#15170F;border:1px solid #D4D7C9;border-radius:10px;padding:8px 12px;text-decoration:none;font-family:sans-serif">
  <span style="width:22px;height:22px;border-radius:6px;background:#C6F94E;display:inline-flex;align-items:center;justify-content:center">
    <svg width="13" height="13" viewBox="128 120 264 264"><path d="M214 120 L392 120 L392 298 Z" fill="#15170F"></path><path d="M156 356 L322 190" stroke="#15170F" stroke-width="78" fill="none"></path></svg>
  </span>
  <span style="display:flex;flex-direction:column;line-height:1.2">
    <span style="font-weight:700;font-size:12px;color:#F5F6F0">Featured on launched.tools</span>
    <span style="font-size:10px;color:#878C79">REVIEWED ✓</span>
  </span>
</a>`;

describe("sanitizeHtml", () => {
	it("launched.tools 的徽章原樣保留（樣式、SVG、連結）", () => {
		const out = sanitizeHtml(LAUNCHED);
		expect(out).toContain('href="https://launched.tools/tools/techkit-job-photo-timestamp"');
		expect(out).toContain('rel="noopener"');
		expect(out).toContain("display:inline-flex");
		expect(out).toContain('viewBox="128 120 264 264"');
		expect(out).toContain('stroke-width="78"');
		expect(out).toContain("Featured on launched.tools");
		expect(firstHref(out)).toBe("https://launched.tools/tools/techkit-job-photo-timestamp");
		expect(textContent(out)).toBe("Featured on launched.tools REVIEWED ✓");
	});

	it("純文字連結", () => {
		expect(sanitizeHtml('<a href="https://www.showmysites.com" target="_blank" rel="noopener">ShowMySites</a>')).toBe('<a href="https://www.showmysites.com" target="_blank" rel="noopener">ShowMySites</a>');
	});

	it("target=_blank 一定補上 noopener，保留 nofollow", () => {
		expect(sanitizeHtml('<a href="https://a.example" target="_blank" rel="nofollow">x</a>')).toBe('<a href="https://a.example" target="_blank" rel="noopener nofollow">x</a>');
	});

	it.each([
		['<script>alert(1)</script><a href="https://a.example">ok</a>', "<script"],
		['<img src="https://a.example/x.png" onerror="alert(1)">', "onerror"],
		['<a href="javascript:alert(1)">x</a>', "javascript:"],
		['<a href="JaVaScRiPt&#58;alert(1)">x</a>', "alert"],
		['<a href="http://a.example">x</a>', "http://"],
		['<iframe src="https://evil.example"></iframe>', "iframe"],
		['<svg><script>alert(1)</script></svg>', "script"],
		['<svg><foreignObject><div onclick="x">y</div></foreignObject></svg>', "onclick"],
		['<div style="background:url(https://evil.example/t.gif)">x</div>', "url("],
		['<div style="position:fixed;inset:0;z-index:9999">x</div>', "position"],
		['<div style="width:expression(alert(1))">x</div>', "expression"],
		['<style>body{display:none}</style>', "display:none"],
		['<a href="https://a.example" style="color:red\;behavior:url(x)">x</a>', "behavior"],
		['<svg><path d="M0 0" fill="url(javascript:alert(1))"/></svg>', "javascript"],
		['<form action="https://evil.example"><input name="p"></form>', "form"],
		['<a href="https://a.example"><a href="https://b.example">nested</a></a>', "b.example"],
		['<!-- <script>alert(1)</script> -->', "script"],
		['<img src=x onerror=alert(1)>', "onerror"],
		["<div style='color:red' onmouseover='alert(1)'>x</div>", "onmouseover"],
		['<svg><a xlink:href="javascript:alert(1)">x</a></svg>', "javascript"],
	])("擋下 %s", (input, banned) => {
		expect(sanitizeHtml(input).toLowerCase()).not.toContain(banned.toLowerCase());
	});

	it("沒關好的標籤會補關，多出來的關閉標籤丟掉", () => {
		expect(sanitizeHtml('<a href="https://a.example"><span>x')).toBe('<a href="https://a.example"><span>x</span></a>');
		expect(sanitizeHtml("x</span></div>")).toBe("x");
	});

	it("文字裡的 < > 會跳脫", () => {
		expect(sanitizeHtml("<span>a &lt;b&gt; c</span>")).toBe("<span>a &lt;b&gt; c</span>");
	});

	it("太長的直接拒絕", () => {
		expect(sanitizeHtml(`<span>${"x".repeat(9000)}</span>`)).toBe("");
	});
});

describe("sanitizeStyle", () => {
	it("只留排版屬性", () => {
		expect(sanitizeStyle("display:flex; position:absolute; color:#fff !important; background-image:url(x)")).toBe("display:flex;color:#fff");
	});
});
