import type { RenderBadge as Badge, WallSettings } from "./types";
import { escapeXml as esc } from "./shield-svg";
import { isPlainTextLink, sanitizeHtml, textContent } from "./sanitize-html";

/**
 * 牆的 HTML 片段：只有 <a>、<img>（深色版用 <picture>）和一段帶前綴的 <style>，
 * 不載入任何腳本、不追蹤，伺服器輸出後目錄站的爬蟲直接看得到連結。前後端共用（控制台預覽用同一份）。
 */
export type RenderWall = {
	id: string;
	name: string;
	settings: WallSettings;
	badges: Badge[];
	appUrl: string;
	poweredBy: boolean;
};

export function badgeImage(b: Badge, appUrl: string) {
	if (b.kind === "shield") return { light: `${appUrl}/b/${b.id}.svg`, dark: null as string | null };
	return { light: b.imgLight ?? "", dark: b.imgDark };
}

export function badgeRel(b: Badge) {
	return ["noopener", b.rel].filter(Boolean).join(" ");
}

export function visibleBadges<T extends Badge>(badges: T[]): T[] {
	return badges.filter((b) => b.visible).sort((a, b) => a.position - b.position);
}

/** 反轉亮度但保留色相 */
export const INVERT = "invert(1) hue-rotate(180deg)";

/** 依牆的配色設定決定要不要（在哪種模式）反轉 */
function adaptClass(adapt: Badge["adapt"], theme: WallSettings["theme"], cls: string) {
	if (adapt === "none") return "";
	if (theme === "auto") return adapt === "invert-dark" ? `${cls}-vd` : `${cls}-vl`;
	// 固定配色：只有在那種模式需要反轉時才套
	if ((theme === "dark" && adapt === "invert-dark") || (theme === "light" && adapt === "invert-light")) return `${cls}-f`;
	return "";
}

export function renderWallHtml(w: RenderWall) {
	const s = w.settings;
	const cls = `bw-${w.id}`;
	const badges = visibleBadges(w.badges);
	// 跑馬燈沒有對齊設定（控制台不顯示），它的替代排版和 Powered by 一律置中
	const align = s.layout === "marquee" ? "center" : s.align;
	const justify = align === "start" ? "flex-start" : align === "end" ? "flex-end" : "center";
	// 統一高度：所有徽章縮放到同一個高度，寬度照比例（設成 0 時各自用原始尺寸）
	const H = s.height;
	const h = H > 0 ? `height:${H}px;width:auto;object-fit:contain;` : "";

	const item = (b: Badge, hidden = false) => {
		// HTML 徽章：照目錄站給的樣子輸出（存的時候已清理過，輸出前再清一次保險）
		if (b.kind === "html") {
			const html = sanitizeHtml(b.html ?? "");
			if (!html) return "";
			const body = hidden ? html.replace(/<a\b/g, '<a tabindex="-1"') : html;
			const aria = hidden ? ' aria-hidden="true"' : "";
			// 純文字連結：做成和其他徽章同高的膠囊，不放大文字
			if (isPlainTextLink(html)) return `<span class="${cls}-l"${aria}>${body}</span>`;
			// 自帶樣式的徽章：用新增時量到的原始高度等比例縮放
			const zoom = H > 0 && b.height ? Math.round((H / b.height) * 1000) / 1000 : 1;
			return `<span class="${cls}-h"${zoom !== 1 ? ` style="zoom:${zoom}"` : ""}${aria}>${body}</span>`;
		}
		const img = badgeImage(b, w.appUrl);
		const light = s.theme === "dark" && img.dark ? img.dark : img.light;
		const size = b.width && b.height ? ` width="${b.width}" height="${b.height}"` : "";
		// 只有一種配色時補上另一種：反轉亮度、色相轉回來，黑字變白字、顏色大致不變
		const flip = img.dark ? "" : adaptClass(b.adapt, s.theme, cls);
		const tag = `<img src="${esc(light)}" alt="${esc(b.name)}"${size}${flip ? ` class="${flip}"` : ""} loading="lazy" decoding="async" style="${h}max-width:100%;display:block;border:0">`;
		const pic = s.theme === "auto" && img.dark ? `<picture><source media="(prefers-color-scheme: dark)" srcset="${esc(img.dark)}">${tag}</picture>` : tag;
		const aria = hidden ? ' aria-hidden="true" tabindex="-1"' : "";
		if (!b.href) return `<span class="${cls}-i"${aria}>${pic}</span>`;
		return `<a class="${cls}-i" href="${esc(b.href)}" target="_blank" rel="${esc(badgeRel(b))}" title="${esc(b.name)}"${aria}>${pic}</a>`;
	};

	const powered = w.poweredBy
		? `<div class="${cls}-p"><a href="${esc(w.appUrl)}/?ref=${encodeURIComponent(w.id)}" target="_blank" rel="nofollow noopener">Powered by Badgewall</a></div>`
		: "";

	// class 後綴：-i 圖片徽章、-h HTML 徽章、-l 純文字連結膠囊、-p Powered by、-m／-t／-d 跑馬燈、-g 格狀、-r 橫排、
	// -f／-vd／-vl 補深淺色的反轉。新增時不要重複。
	let css = `.${cls}{box-sizing:border-box;width:100%}.${cls}-i{display:inline-block;line-height:0;flex:none;text-decoration:none}.${cls}-h{display:inline-block;flex:none;line-height:normal}.${cls}-f{filter:${INVERT}}@media (prefers-color-scheme:dark){.${cls}-vd{filter:${INVERT}}}@media (prefers-color-scheme:light){.${cls}-vl{filter:${INVERT}}}.${cls}-l{display:inline-flex;flex:none}.${cls}-l a{display:inline-flex;align-items:center;box-sizing:border-box;height:${H > 0 ? H : 40}px;padding:0 ${Math.round((H > 0 ? H : 40) * 0.4)}px;border:1px solid rgba(127,127,127,.35);border-radius:${Math.round((H > 0 ? H : 40) * 0.22)}px;font:600 ${Math.max(11, Math.round((H > 0 ? H : 40) * 0.3))}px/1 system-ui,sans-serif;color:inherit;text-decoration:none;white-space:nowrap}.${cls}-p{margin-top:8px;text-align:${align === "start" ? "left" : align === "end" ? "right" : "center"};font:11px/1.4 system-ui,sans-serif;opacity:.6}.${cls}-p a{color:inherit;text-decoration:none}`;
	let body: string;

	if (s.layout === "marquee" && badges.length) {
		css += `.${cls}-m{overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}.${cls}-t{display:flex;width:max-content;gap:${s.gap}px;align-items:center;animation:${cls}-k ${s.speed}s linear infinite}.${cls}-m:hover .${cls}-t{animation-play-state:paused}@keyframes ${cls}-k{to{transform:translateX(calc(-50% - ${s.gap / 2}px))}}@media (prefers-reduced-motion:reduce){.${cls}-t{animation:none;flex-wrap:wrap;width:auto;justify-content:${justify}}.${cls}-d{display:none}}`;
		body = `<div class="${cls}-m"><div class="${cls}-t">${badges.map((b) => item(b)).join("")}<span class="${cls}-d" style="display:contents">${badges.map((b) => item(b, true)).join("")}</span></div></div>`;
	} else if (s.layout === "grid") {
		const min = s.height > 0 ? Math.round(s.height * 4.6) : 220;
		css += `.${cls}-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(${min}px,1fr));gap:${s.gap}px;justify-items:${justify === "flex-start" ? "start" : justify === "flex-end" ? "end" : "center"};align-items:center}`;
		body = `<div class="${cls}-g">${badges.map((b) => item(b)).join("")}</div>`;
	} else {
		css += `.${cls}-r{display:flex;flex-wrap:wrap;gap:${s.gap}px;align-items:center;justify-content:${justify}}`;
		body = `<div class="${cls}-r">${badges.map((b) => item(b)).join("")}</div>`;
	}

	return `<div class="${cls}" data-badgewall="${esc(w.id)}"><style>${css}</style>${body}${powered}</div>`;
}

/** README 用的 Markdown：每個徽章各自可點 */
export function renderWallMarkdown(w: RenderWall) {
	return visibleBadges(w.badges)
		.map((b) => {
			// HTML 徽章在 README 裡放不了，改成文字連結
			if (b.kind === "html") return b.href ? `[${b.name.replace(/[[\]]/g, "")}](${b.href})` : "";
			const img = badgeImage(b, w.appUrl).light;
			const tag = `![${b.name.replace(/[[\]]/g, "")}](${img})`;
			return b.href ? `[${tag}](${b.href})` : tag;
		})
		.filter(Boolean)
		.join("\n");
}

/** JSON 端點的資料（SDK 和自己渲染的人用） */
export function wallJson(w: RenderWall) {
	return {
		version: 1,
		id: w.id,
		name: w.name,
		settings: w.settings,
		poweredBy: w.poweredBy ? { text: "Powered by Badgewall", href: `${w.appUrl}/?ref=${encodeURIComponent(w.id)}`, rel: "nofollow noopener" } : null,
		badges: visibleBadges(w.badges).map((b) => {
			if (b.kind === "html") {
				// height：HTML 徽章的原始高度，SDK 用來縮放到和其他徽章同高
				return { id: b.id, kind: b.kind, name: b.name, href: b.href, rel: null, image: null, html: sanitizeHtml(b.html ?? ""), text: textContent(b.html ?? ""), height: b.height };
			}
			const img = badgeImage(b, w.appUrl);
			// image.adapt：沒有深色圖時建議的處理（invert-dark＝深色模式套 filter: invert(1) hue-rotate(180deg)）
			return {
				id: b.id,
				kind: b.kind,
				name: b.name,
				href: b.href,
				rel: badgeRel(b),
				image: { light: img.light, dark: img.dark, width: b.width, height: b.height, adapt: img.dark ? "none" : b.adapt },
				html: null,
				text: null,
				height: null,
			};
		}),
		generatedAt: new Date().toISOString(),
	};
}
