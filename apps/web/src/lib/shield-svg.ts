/**
 * shields 風格的徽章 SVG（flat、flat-square、for-the-badge）。純函式，前後端共用。
 * 字寬表是 Verdana 11px 的 ASCII 32–126 前進寬度，由系統字型檔算出（scripts 不需要重跑）。
 */
const VERDANA_11 = [3.867, 4.329, 5.049, 9.002, 6.993, 11.838, 7.992, 2.954, 4.995, 4.995, 6.993, 9.002, 4.001, 4.995, 4.001, 4.995, 6.993, 6.993, 6.993, 6.993, 6.993, 6.993, 6.993, 6.993, 6.993, 6.993, 4.995, 4.995, 9.002, 9.002, 9.002, 6.0, 11.0, 7.52, 7.541, 7.681, 8.476, 6.956, 6.322, 8.529, 8.266, 4.63, 5.0, 7.622, 6.123, 9.271, 8.229, 8.658, 6.633, 8.658, 7.648, 7.52, 6.778, 8.051, 7.52, 10.876, 7.536, 6.768, 7.536, 4.995, 4.995, 4.995, 9.002, 6.993, 6.993, 6.606, 6.854, 5.731, 6.854, 6.553, 3.867, 6.854, 6.961, 3.019, 3.787, 6.51, 3.019, 10.699, 6.961, 6.676, 6.854, 6.854, 4.694, 5.731, 4.334, 6.961, 6.51, 9.002, 6.51, 6.51, 5.779, 6.982, 4.995, 6.982, 9.002];
const VERDANA_BOLD_11 = [3.76, 4.426, 6.461, 9.539, 7.82, 13.992, 9.485, 3.652, 5.978, 5.978, 7.82, 9.539, 3.975, 5.28, 3.975, 7.584, 7.82, 7.82, 7.82, 7.82, 7.82, 7.82, 7.82, 7.82, 7.82, 7.82, 4.426, 4.426, 9.539, 9.539, 9.539, 6.784, 10.603, 8.54, 8.379, 7.96, 9.131, 7.514, 7.154, 8.921, 9.211, 6.005, 6.107, 8.481, 7.009, 10.425, 9.313, 9.351, 8.062, 9.351, 8.604, 7.815, 7.498, 8.932, 8.4, 12.413, 8.4, 8.105, 7.611, 5.978, 7.584, 5.978, 9.539, 7.82, 7.82, 7.348, 7.691, 6.472, 7.691, 7.305, 4.646, 7.691, 7.836, 3.76, 4.431, 7.38, 3.76, 11.639, 7.836, 7.552, 7.691, 7.691, 5.468, 6.526, 5.011, 7.836, 7.149, 10.774, 7.358, 7.16, 6.563, 7.82, 5.978, 7.82, 9.539];

function charWidth(code: number, bold: boolean) {
	if (code >= 32 && code <= 126) return (bold ? VERDANA_BOLD_11 : VERDANA_11)[code - 32];
	// 中日韓等全形字
	if (code >= 0x1100 && (code <= 0x115f || (code >= 0x2e80 && code <= 0xa4cf) || (code >= 0xac00 && code <= 0xd7a3) || (code >= 0xf900 && code <= 0xfaff) || (code >= 0xfe30 && code <= 0xfe4f) || (code >= 0xff00 && code <= 0xff60) || (code >= 0x20000 && code <= 0x3fffd))) return 11;
	return 7;
}

export function textWidth(text: string, size = 11, bold = false) {
	let w = 0;
	for (const ch of text) w += charWidth(ch.codePointAt(0)!, bold);
	return (w * size) / 11;
}

const NAMED: Record<string, string> = {
	brightgreen: "#4c1",
	success: "#4c1",
	green: "#97ca00",
	yellowgreen: "#a4a61d",
	yellow: "#dfb317",
	orange: "#fe7d37",
	important: "#fe7d37",
	red: "#e05d44",
	critical: "#e05d44",
	blue: "#007ec6",
	informational: "#007ec6",
	blueviolet: "#8a2be2",
	grey: "#555",
	gray: "#555",
	lightgrey: "#9f9f9f",
	lightgray: "#9f9f9f",
	inactive: "#9f9f9f",
	black: "#000",
	white: "#fff",
};

export function normalizeColor(value: string | null | undefined, fallback: string) {
	if (!value) return fallback;
	const v = value.trim().toLowerCase();
	if (NAMED[v]) return NAMED[v];
	if (/^#?([0-9a-f]{3}|[0-9a-f]{6})$/.test(v)) return v.startsWith("#") ? v : `#${v}`;
	return fallback;
}

function brightness(hex: string) {
	let h = hex.replace("#", "");
	if (h.length === 3) h = h.split("").map((c) => c + c).join("");
	const r = Number.parseInt(h.slice(0, 2), 16);
	const g = Number.parseInt(h.slice(2, 4), 16);
	const b = Number.parseInt(h.slice(4, 6), 16);
	return (r * 299 + g * 587 + b * 114) / 255000;
}

export function escapeXml(s: string) {
	return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export type ShieldRender = {
	label?: string | null;
	message: string;
	color?: string | null;
	labelColor?: string | null;
	style?: "flat" | "flat-square" | "for-the-badge";
	/** 多個 SVG 內嵌在同一份文件時，避免 id 衝突 */
	idPrefix?: string;
};

export type ShieldResult = { svg: string; width: number; height: number };

export function renderShield(opts: ShieldRender): ShieldResult {
	const style = opts.style ?? "flat";
	const color = normalizeColor(opts.color, "#4c1");
	const labelColor = normalizeColor(opts.labelColor, "#555");
	const label = (opts.label ?? "").trim();
	const message = opts.message.trim() || "—";
	const id = opts.idPrefix ?? "bw";
	const title = escapeXml(label ? `${label}: ${message}` : message);
	const fg = (bg: string) => (brightness(bg) > 0.69 ? { text: "#333", shadow: "#ccc" } : { text: "#fff", shadow: "#010101" });

	if (style === "for-the-badge") {
		const L = label.toUpperCase();
		const M = message.toUpperCase();
		const spacing = 1.25;
		const lw = L ? Math.round(textWidth(L, 10) + spacing * L.length + 24) : 0;
		const mw = Math.round(textWidth(M, 10, true) + spacing * M.length + 24);
		const w = lw + mw;
		const lf = fg(labelColor);
		const mf = fg(color);
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="28" role="img" aria-label="${title}"><title>${title}</title><g shape-rendering="crispEdges">${lw ? `<rect width="${lw}" height="28" fill="${labelColor}"/>` : ""}<rect x="${lw}" width="${mw}" height="28" fill="${color}"/></g><g text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="100" letter-spacing="${spacing * 10}">${lw ? `<text transform="scale(.1)" x="${lw * 5}" y="175" textLength="${(lw - 24) * 10}" fill="${lf.text}">${escapeXml(L)}</text>` : ""}<text transform="scale(.1)" x="${(lw + mw / 2) * 10}" y="175" textLength="${(mw - 24) * 10}" fill="${mf.text}" font-weight="bold">${escapeXml(M)}</text></g></svg>`;
		return { svg, width: w, height: 28 };
	}

	const lw = label ? Math.round(textWidth(label) + 10) : 0;
	const mw = Math.round(textWidth(message) + 10);
	const w = lw + mw;
	const flat = style === "flat";
	const lf = fg(labelColor);
	const mf = fg(color);
	const text = (x: number, tw: number, s: string, f: { text: string; shadow: string }) =>
		`<text aria-hidden="true" x="${x * 10}" y="150" fill="${f.shadow}" fill-opacity=".3" transform="scale(.1)" textLength="${tw * 10}">${escapeXml(s)}</text><text x="${x * 10}" y="140" transform="scale(.1)" fill="${f.text}" textLength="${tw * 10}">${escapeXml(s)}</text>`;
	const svg =
		`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="${title}"><title>${title}</title>` +
		(flat ? `<linearGradient id="${id}-s" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="${id}-r"><rect width="${w}" height="20" rx="3" fill="#fff"/></clipPath>` : "") +
		`<g${flat ? ` clip-path="url(#${id}-r)"` : ' shape-rendering="crispEdges"'}>${lw ? `<rect width="${lw}" height="20" fill="${labelColor}"/>` : ""}<rect x="${lw}" width="${mw}" height="20" fill="${color}"/>${flat ? `<rect width="${w}" height="20" fill="url(#${id}-s)"/>` : ""}</g>` +
		`<g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="110">` +
		(lw ? text(lw / 2, lw - 10, label, lf) : "") +
		text(lw + mw / 2, mw - 10, message, mf) +
		`</g></svg>`;
	return { svg, width: w, height: 20 };
}
