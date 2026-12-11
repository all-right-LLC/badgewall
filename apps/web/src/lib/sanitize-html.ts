import { isSafeUrl } from "./url";

/**
 * 目錄站給的 HTML 徽章（純文字連結、自帶 inline style 和 SVG 的徽章）的白名單清理。
 * 前後端共用：存進資料庫前在伺服器清一次，控制台預覽時也用同一份。
 *
 * 原則：只留排版用的標籤和屬性；連結和圖片只接受公開的 https；style 只留排版屬性，
 * 不准 url()、position（避免蓋住宿主網站）和任何能執行東西的寫法。不在白名單的標籤丟掉但保留文字，
 * script／style 這類連內容一起丟。
 */
export const MAX_HTML_LENGTH = 8000;

const TAGS = new Set(["a", "span", "div", "p", "b", "strong", "i", "em", "small", "br", "img", "picture", "source", "svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "tspan"]);
const VOID = new Set(["br", "img", "source", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon"]);
// 連內容一起丟掉
const DROP_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "textarea", "select", "title", "head", "form", "button", "foreignobject", "math"]);

const COMMON_ATTRS = new Set(["title", "aria-label", "aria-hidden", "role", "style", "width", "height", "class"]);
const TAG_ATTRS: Record<string, Set<string>> = {
	a: new Set(["href", "target", "rel"]),
	img: new Set(["src", "alt", "loading", "decoding"]),
	source: new Set(["srcset", "media", "type"]),
	svg: new Set(["viewbox", "xmlns", "fill", "stroke", "preserveaspectratio"]),
};
const SVG_ATTRS = new Set(["d", "fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-miterlimit", "fill-rule", "clip-rule", "fill-opacity", "stroke-opacity", "opacity", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "dx", "dy", "points", "transform", "font-size", "font-weight", "font-family", "text-anchor", "dominant-baseline"]);
const SVG_TAGS = new Set(["svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "tspan"]);
// SVG 屬性名稱要保留大小寫
const CASE: Record<string, string> = { viewbox: "viewBox", preserveaspectratio: "preserveAspectRatio" };

const STYLE_PROPS = new Set([
	"display", "flex", "flex-direction", "flex-wrap", "flex-grow", "flex-shrink", "flex-basis", "align-items", "align-self", "justify-content", "gap", "row-gap", "column-gap",
	"width", "height", "min-width", "min-height", "max-width", "max-height", "box-sizing",
	"margin", "margin-top", "margin-right", "margin-bottom", "margin-left", "padding", "padding-top", "padding-right", "padding-bottom", "padding-left",
	"border", "border-top", "border-right", "border-bottom", "border-left", "border-width", "border-style", "border-color", "border-radius",
	"background", "background-color", "color", "opacity", "box-shadow",
	"font", "font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-transform", "text-decoration", "text-align", "white-space", "vertical-align", "overflow", "text-overflow",
	"fill", "stroke",
]);

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(s: string) {
	return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (m, e: string) => {
		if (e[0] === "#") {
			const code = e[1] === "x" || e[1] === "X" ? Number.parseInt(e.slice(2), 16) : Number.parseInt(e.slice(1), 10);
			return Number.isFinite(code) && code > 0 && code < 0x110000 ? String.fromCodePoint(code) : "";
		}
		return ENTITIES[e.toLowerCase()] ?? m;
	});
}
function escText(s: string) {
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escAttr(s: string) {
	return escText(s).replace(/"/g, "&quot;");
}

/** style 只留白名單屬性，值不能有 url()、expression、反斜線、註解等 */
export function sanitizeStyle(style: string) {
	const out: string[] = [];
	for (const decl of style.split(";")) {
		const i = decl.indexOf(":");
		if (i < 0) continue;
		const prop = decl.slice(0, i).trim().toLowerCase();
		const value = decl.slice(i + 1).trim().replace(/\s*!important$/i, "");
		if (!STYLE_PROPS.has(prop) || !value) continue;
		if (/url\s*\(|expression|javascript:|@|\\|\/\*|<|>|var\s*\(|attr\s*\(|image-set|element\s*\(/i.test(value)) continue;
		if (value.length > 200) continue;
		out.push(`${prop}:${value}`);
	}
	return out.join(";");
}

function sanitizeAttr(tag: string, name: string, raw: string): string | null {
	const value = decode(raw).trim();
	if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) return null;
	switch (name) {
		case "href":
			return isSafeUrl(value) ? value : null;
		case "src":
			return isSafeUrl(value) ? value : null;
		case "srcset": {
			const urls = value.split(",").map((part) => part.trim().split(/\s+/)[0]);
			return urls.every(isSafeUrl) ? value : null;
		}
		case "style": {
			const s = sanitizeStyle(value);
			return s || null;
		}
		case "target":
			return value === "_blank" ? "_blank" : null;
		case "rel": {
			const allowed = value
				.toLowerCase()
				.split(/\s+/)
				.filter((r) => ["noopener", "noreferrer", "nofollow", "sponsored", "ugc"].includes(r));
			return allowed.length ? allowed.join(" ") : null;
		}
		case "loading":
			return value === "lazy" || value === "eager" ? value : null;
		case "decoding":
			return ["async", "sync", "auto"].includes(value) ? value : null;
		case "class":
			// 只留簡單的 class 名稱，避免撞到宿主網站的版面 class 也沒什麼害處
			return /^[\w\s-]{1,100}$/.test(value) ? value : null;
		default:
			// SVG 的顏色等屬性也不准 url()、javascript:
			if (/url\s*\(|javascript:|expression/i.test(value)) return null;
			return value.length <= 2000 ? value : null;
	}
}

function allowedAttr(tag: string, name: string) {
	if (name.startsWith("on") || name.includes(":")) return false;
	if (COMMON_ATTRS.has(name)) return true;
	if (TAG_ATTRS[tag]?.has(name)) return true;
	return SVG_TAGS.has(tag) && SVG_ATTRS.has(name);
}

const TOKEN = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<![^>]*>|<\?[^>]*>|<\/\s*([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</g;
const ATTR = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export function sanitizeHtml(input: string): string {
	const html = input.slice(0, MAX_HTML_LENGTH * 2);
	const out: string[] = [];
	const stack: string[] = [];
	let dropDepth = 0;
	let dropTag = "";
	let m: RegExpExecArray | null;
	TOKEN.lastIndex = 0;
	while ((m = TOKEN.exec(html))) {
		const [token, closeName, openName, attrText] = m;
		if (closeName !== undefined) {
			const name = closeName.toLowerCase();
			if (dropDepth) {
				if (name === dropTag) dropDepth--;
				continue;
			}
			// 只關掉有開過的標籤，順便補關中間沒關的
			const at = stack.lastIndexOf(name);
			if (at >= 0) while (stack.length > at) out.push(`</${stack.pop()}>`);
			continue;
		}
		if (openName !== undefined) {
			const name = openName.toLowerCase();
			const selfClosing = /\/\s*$/.test(attrText);
			if (dropDepth) {
				if (name === dropTag && !selfClosing) dropDepth++;
				continue;
			}
			if (DROP_CONTENT.has(name)) {
				if (!selfClosing) {
					dropTag = name;
					dropDepth = 1;
				}
				continue;
			}
			if (!TAGS.has(name)) continue;
			// 連結不能巢狀
			if (name === "a" && stack.includes("a")) continue;
			const attrs: string[] = [];
			const seen = new Set<string>();
			let target = false;
			let rel: string | null = null;
			ATTR.lastIndex = 0;
			let a: RegExpExecArray | null;
			while ((a = ATTR.exec(attrText.replace(/\/\s*$/, "")))) {
				const attrName = a[1].toLowerCase();
				if (seen.has(attrName) || !allowedAttr(name, attrName)) continue;
				seen.add(attrName);
				const value = sanitizeAttr(name, attrName, a[2] ?? a[3] ?? a[4] ?? "");
				if (value === null) continue;
				if (attrName === "target") target = true;
				if (attrName === "rel") {
					rel = value;
					continue;
				}
				attrs.push(`${CASE[attrName] ?? attrName}="${escAttr(value)}"`);
			}
			// 開新分頁一定加 noopener
			if (name === "a" && target) rel = [...new Set(["noopener", ...(rel ?? "").split(" ").filter(Boolean)])].join(" ");
			if (rel) attrs.push(`rel="${escAttr(rel)}"`);
			if (name === "img" && !seen.has("src")) continue;
			const open = `<${name}${attrs.length ? " " + attrs.join(" ") : ""}`;
			if (VOID.has(name)) out.push(`${open}${SVG_TAGS.has(name) ? "/" : ""}>`);
			else if (selfClosing && SVG_TAGS.has(name)) out.push(`${open}/>`);
			else {
				out.push(`${open}>`);
				stack.push(name);
			}
			continue;
		}
		if (token.startsWith("<!") || token.startsWith("<?")) continue;
		if (dropDepth) continue;
		out.push(escText(decode(token)));
	}
	while (stack.length) out.push(`</${stack.pop()}>`);
	const result = out.join("").trim();
	return result.length > MAX_HTML_LENGTH ? "" : result;
}

/** 只有一個不帶樣式的文字連結（例如 ShowMySites 給的 <a>名稱</a>） */
export function isPlainTextLink(html: string) {
	return /^<a\b(?![^>]*\sstyle=)[^>]*>[^<]*<\/a>$/.test(html.trim());
}

/** 取出第一個連結（健康檢查和 README 的備援連結用） */
export function firstHref(html: string) {
	const m = html.match(/<a\b[^>]*\shref="([^"]+)"/i);
	return m ? decode(m[1]) : null;
}

/** 純文字內容（命名、README 備援用） */
export function textContent(html: string) {
	return decode(html.replace(/<(svg|style|script)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " "))
		.replace(/\s+/g, " ")
		.trim();
}
