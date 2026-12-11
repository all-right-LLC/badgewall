import { firstHref, sanitizeHtml, textContent } from "./sanitize-html";

/**
 * 解析使用者貼上的徽章嵌入碼，不依賴 DOM，前後端都能用：
 * - 圖片徽章：<a><img></a>、<picture> 深色版、Markdown（[![alt](img)](href)）、單純的圖片網址
 * - HTML 徽章：連結裡不是只有一張圖（純文字連結、自帶 inline style／SVG 的徽章），整段清理後原樣保留
 */
export type ParsedBadge = {
	kind: "image" | "html";
	/** html 類：清理過的 HTML */
	html?: string;
	name: string;
	href: string | null;
	imgLight: string;
	imgDark: string | null;
	width: number | null;
	height: number | null;
	rel: string | null;
};

function decode(value: string) {
	return value
		.replace(/&amp;/g, "&")
		.replace(/&quot;/g, '"')
		.replace(/&#0?39;|&apos;/g, "'")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.trim();
}

function attr(tag: string, name: string) {
	const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
	return m ? decode(m[1] ?? m[2] ?? m[3] ?? "") : null;
}

function px(value: string | null) {
	if (!value) return null;
	const n = Number.parseInt(value.replace(/px$/i, ""), 10);
	return Number.isFinite(n) && n > 0 ? n : null;
}

/** 從 style 裡找寬高（有些目錄站用 style="width: 250px; height: 54px"） */
function styleSize(tag: string, prop: "width" | "height") {
	const style = attr(tag, "style");
	if (!style) return null;
	const m = style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*(\\d+)px`, "i"));
	return m ? Number(m[1]) : null;
}

/** 從網址或 alt 推一個好讀的名字 */
export function guessName(alt: string | null, href: string | null, img: string) {
	const clean = alt
		?.replace(/\s*[-|–—]\s*(featured|listed|launched).*$/i, "")
		.replace(/^(featured|listed|launched)\s+on\s+/i, "")
		.replace(/\s+badge$/i, "")
		.trim();
	if (clean) return clean.slice(0, 80);
	for (const u of [href, img]) {
		if (!u) continue;
		try {
			const host = new URL(u).hostname.replace(/^www\./, "");
			const base = host.split(".").slice(-2, -1)[0] ?? host;
			return base.charAt(0).toUpperCase() + base.slice(1);
		} catch {
			/* 換下一個 */
		}
	}
	return "Badge";
}

function absolutize(src: string | null) {
	if (!src) return null;
	if (src.startsWith("//")) return `https:${src}`;
	return src;
}

/** 連結裡只有一張圖（或 <picture>）和空白，才當成圖片徽章 */
function onlyImage(inner: string) {
	const imgs = inner.match(/<img\b/gi) ?? [];
	if (imgs.length !== 1) return false;
	const rest = inner.replace(/<\/?(picture|source|img)\b[^>]*>/gi, "").trim();
	return rest === "";
}

function htmlBadge(snippet: string, title: string | null): ParsedBadge | null {
	const html = sanitizeHtml(snippet);
	if (!html) return null;
	const href = firstHref(html);
	const text = textContent(html);
	// 名稱：title 屬性 > 第一段文字（「Featured on X REVIEWED」取 X）> 網域
	const firstLine = snippet
		.replace(/<(svg|style|script)\b[\s\S]*?<\/\1>/gi, "")
		.split(/<\/?(?:span|div|p|br|small|b|strong)\b[^>]*>/i)
		.map((part) => part.replace(/<[^>]*>/g, "").trim())
		.find(Boolean);
	return { kind: "html", html, name: guessName(title ?? firstLine ?? (text || null), href, href ?? ""), href, imgLight: "", imgDark: null, width: null, height: null, rel: null };
}

function parseHtml(input: string): ParsedBadge[] {
	const out: ParsedBadge[] = [];
	const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
	let m: RegExpExecArray | null;
	const used: [number, number][] = [];
	while ((m = anchorRe.exec(input))) {
		const aTag = `<a ${m[1]}>`;
		const inner = m[2];
		used.push([m.index, m.index + m[0].length]);
		if (onlyImage(inner)) {
			out.push(fromImg(inner.match(/<img\b[^>]*>/i)![0], inner, attr(aTag, "href"), attr(aTag, "rel")));
		} else {
			const badge = htmlBadge(m[0], attr(aTag, "title"));
			if (badge) out.push(badge);
		}
	}
	// 沒有被 <a> 包住的圖片
	const imgRe = /<img\b[^>]*>/gi;
	while ((m = imgRe.exec(input))) {
		const at = m.index;
		if (used.some(([s, e]) => at >= s && at < e)) continue;
		out.push(fromImg(m[0], "", null, null));
	}
	return out.filter((b) => b.kind === "html" || b.imgLight);
}

function fromImg(img: string, context: string, href: string | null, rel: string | null): ParsedBadge {
	const src = absolutize(attr(img, "src")) ?? "";
	// <picture><source media="(prefers-color-scheme: dark)" srcset="…">
	let dark: string | null = null;
	const sources = context.match(/<source\b[^>]*>/gi) ?? [];
	for (const s of sources) {
		if (/prefers-color-scheme:\s*dark/i.test(attr(s, "media") ?? "")) dark = absolutize(attr(s, "srcset")?.split(/\s+/)[0] ?? null);
	}
	const relClean = rel
		?.split(/\s+/)
		.map((r) => r.toLowerCase())
		.find((r) => r === "nofollow" || r === "sponsored" || r === "ugc");
	return {
		kind: "image",
		name: guessName(attr(img, "alt") ?? attr(img, "title"), href, src),
		href: absolutize(href),
		imgLight: src,
		imgDark: dark,
		width: px(attr(img, "width")) ?? styleSize(img, "width"),
		height: px(attr(img, "height")) ?? styleSize(img, "height"),
		rel: relClean ?? null,
	};
}

function parseMarkdown(input: string): ParsedBadge[] {
	const out: ParsedBadge[] = [];
	// [![alt](img)](href) 和單獨的 ![alt](img)
	const re = /(\[)?!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)(?:\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\))?/g;
	let m: RegExpExecArray | null;
	while ((m = re.exec(input))) {
		const [, , alt, img, href] = m;
		out.push({ kind: "image", name: guessName(alt || null, href ?? null, img), href: href ?? null, imgLight: img, imgDark: null, width: null, height: null, rel: null });
	}
	return out;
}

export function parseEmbed(input: string): ParsedBadge[] {
	const text = input.trim();
	if (!text) return [];
	// HTML 和 Markdown 可能混在一起貼
	const html = /<(a|img)\b/i.test(text) ? parseHtml(text) : [];
	const md = parseMarkdown(text.replace(/<[^>]*>/g, " "));
	if (html.length || md.length) return [...html, ...md];
	// 單純的圖片網址（每行一個）
	return text
		.split(/\s+/)
		.filter((line) => /^https?:\/\//i.test(line))
		.map((url) => ({ kind: "image" as const, name: guessName(null, null, url), href: null, imgLight: url, imgDark: null, width: null, height: null, rel: null }));
}
