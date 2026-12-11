import { edgeCache } from "./cache";
import type { Badge, WallSettings } from "@/lib/model";
import { renderShield } from "@/lib/shield-svg";
import { visibleBadges } from "@/lib/render-wall";
import type { Env } from "../env";
import { shieldSvg } from "./shield-badge";

/**
 * README 用的合成 SVG：GitHub 等處的 SVG 圖片不能再載入外部資源，所以把每個徽章抓下來轉成 data URI 內嵌。
 * 整張圖只能有一個連結（README 裡包一層 <a>），要個別可點請用 .md 端點。
 */
const MAX_IMAGE_BYTES = 300_000;
const MAX_ITEMS = 40;

type Item = { href: string; w: number; h: number; invert?: boolean };

function b64(bytes: Uint8Array) {
	let s = "";
	for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
	return btoa(s);
}

/** 從圖片檔頭讀尺寸（PNG、GIF、SVG、JPEG），讀不到就回 null */
export function sniffSize(bytes: Uint8Array, type: string): { w: number; h: number } | null {
	const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50) return { w: dv.getUint32(16), h: dv.getUint32(20) };
	if (bytes.length > 10 && bytes[0] === 0x47 && bytes[1] === 0x49) return { w: dv.getUint16(6, true), h: dv.getUint16(8, true) };
	if (type.includes("svg") || bytes[0] === 0x3c) {
		const head = new TextDecoder().decode(bytes.subarray(0, 2000));
		const tag = head.match(/<svg\b[^>]*>/i)?.[0] ?? "";
		const w = Number.parseFloat(tag.match(/\swidth="([\d.]+)(px)?"/)?.[1] ?? "");
		const h = Number.parseFloat(tag.match(/\sheight="([\d.]+)(px)?"/)?.[1] ?? "");
		if (w > 0 && h > 0) return { w, h };
		const vb = tag.match(/viewBox="[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)[\s,]+([\d.]+)"/);
		if (vb) return { w: Number(vb[1]), h: Number(vb[2]) };
		return null;
	}
	if (bytes[0] === 0xff && bytes[1] === 0xd8) {
		let i = 2;
		while (i + 9 < bytes.length) {
			if (bytes[i] !== 0xff) return null;
			const marker = bytes[i + 1];
			const len = dv.getUint16(i + 2);
			if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) return { h: dv.getUint16(i + 5), w: dv.getUint16(i + 7) };
			i += 2 + len;
		}
	}
	return null;
}

async function fetchImage(url: string, ctx?: ExecutionContext) {
	const cache = edgeCache();
	const key = new Request(`https://badgewall-cache.internal/img/${encodeURIComponent(url)}`);
	let res = cache ? await cache.match(key) : undefined;
	if (!res) {
		const upstream = await fetch(url, { headers: { "user-agent": "Badgewall (+https://badgewall.dev)", accept: "image/*" }, redirect: "follow" });
		if (!upstream.ok) return null;
		const type = upstream.headers.get("content-type") ?? "";
		if (!type.startsWith("image/")) return null;
		const buf = await upstream.arrayBuffer();
		if (buf.byteLength > MAX_IMAGE_BYTES) return null;
		res = new Response(buf, { headers: { "content-type": type, "cache-control": "max-age=3600" } });
		if (cache) {
			const put = cache.put(key, res.clone());
			if (ctx) ctx.waitUntil(put);
			else await put;
		}
	}
	const type = res.headers.get("content-type") ?? "image/png";
	const bytes = new Uint8Array(await res.arrayBuffer());
	return { type, bytes };
}

export async function renderComposite(
	badges: Badge[],
	settings: WallSettings,
	opts: { appUrl: string; maxWidth: number; height?: number; theme: "light" | "dark"; env: Env; ctx?: ExecutionContext },
) {
	const rowH = opts.height ?? (settings.height > 0 ? settings.height : 54);
	const gap = settings.gap;
	const list = visibleBadges(badges).slice(0, MAX_ITEMS);

	const items = (
		await Promise.all(
			list.map(async (b, i): Promise<Item | null> => {
				if (b.kind === "shield" && b.shield) {
					const s = await shieldSvg(b.shield, opts.env, opts.ctx, `c${i}`);
					// 和其他徽章統一高度，寬度照比例
					return { href: `data:image/svg+xml;base64,${b64(new TextEncoder().encode(s.svg))}`, w: Math.round((s.width / s.height) * rowH), h: rowH };
				}
				// HTML 徽章畫不進 SVG，用名稱做一個文字徽章代替
				if (b.kind === "html") {
					const s = renderShield({ message: b.name, color: "#555", idPrefix: `c${i}` });
					return { href: `data:image/svg+xml;base64,${b64(new TextEncoder().encode(s.svg))}`, w: Math.round((s.width / s.height) * rowH), h: rowH };
				}
				const src = opts.theme === "dark" && b.imgDark ? b.imgDark : b.imgLight;
				if (!src) return null;
				try {
					const img = await fetchImage(src, opts.ctx);
					if (!img) return null;
					const size = (b.width && b.height ? { w: b.width, h: b.height } : null) ?? sniffSize(img.bytes, img.type) ?? { w: 250, h: 54 };
					const h = rowH;
					const w = Math.round((size.w / size.h) * h);
					// 沒有深色圖時，照判斷結果在這個配色下反轉
					const invert = !b.imgDark && ((opts.theme === "dark" && b.adapt === "invert-dark") || (opts.theme === "light" && b.adapt === "invert-light"));
					return { href: `data:${img.type};base64,${b64(img.bytes)}`, w, h, invert };
				} catch {
					return null;
				}
			}),
		)
	).filter((x): x is Item => x !== null);

	// 依最大寬度換行，每列置中
	const rows: Item[][] = [];
	let row: Item[] = [];
	let rowWidth = 0;
	for (const it of items) {
		const add = row.length ? gap + it.w : it.w;
		if (row.length && rowWidth + add > opts.maxWidth) {
			rows.push(row);
			row = [];
			rowWidth = 0;
		}
		rowWidth += row.length ? gap + it.w : it.w;
		row.push(it);
	}
	if (row.length) rows.push(row);

	const widths = rows.map((r) => r.reduce((s, it, i) => s + it.w + (i ? gap : 0), 0));
	const width = Math.max(1, ...widths);
	const heights = rows.map((r) => Math.max(...r.map((it) => it.h)));
	const height = Math.max(1, heights.reduce((s, h, i) => s + h + (i ? gap : 0), 0));

	let y = 0;
	let body = "";
	rows.forEach((r, ri) => {
		let x = (width - widths[ri]) / 2;
		for (const it of r) {
			const iy = y + (heights[ri] - it.h) / 2;
			body += `<image href="${it.href}" x="${x}" y="${iy}" width="${it.w}" height="${it.h}" preserveAspectRatio="xMidYMid meet"${it.invert ? ' filter="url(#bw-inv)"' : ""}/>`;
			x += it.w + gap;
		}
		y += heights[ri] + gap;
	});
	if (!items.length) {
		const empty = renderShield({ label: "badgewall", message: "empty", color: "lightgrey" });
		return empty.svg;
	}
	// 反轉亮度、保留色相（和 HTML 嵌入的 invert(1) hue-rotate(180deg) 相同）
	const defs = items.some((it) => it.invert)
		? '<defs><filter id="bw-inv" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="-1 0 0 0 1 0 -1 0 0 1 0 0 -1 0 1 0 0 0 1 0"/><feColorMatrix type="hueRotate" values="180"/></filter></defs>'
		: "";
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">${defs}${body}</svg>`;
}
