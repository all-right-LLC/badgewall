"use client";

import { sanitizeHtml } from "@/lib/sanitize-html";

/**
 * 量 HTML 徽章在頁面上的原始高度（px）：在畫面外放一份、讀完就移除。
 * 嵌入時用「牆的徽章高度 ÷ 原始高度」等比例縮放。量不到時回傳 null（輸出時就不縮放）。
 */
export function measureHtmlHeight(html: string): number | null {
	if (typeof document === "undefined") return null;
	const box = document.createElement("div");
	box.style.cssText = "position:absolute;left:-10000px;top:0;visibility:hidden;font:16px/normal system-ui,sans-serif;color:#000";
	box.innerHTML = `<span style="display:inline-block;line-height:normal">${sanitizeHtml(html)}</span>`;
	document.body.appendChild(box);
	const h = (box.firstElementChild as HTMLElement | null)?.getBoundingClientRect().height ?? 0;
	box.remove();
	return h > 0 ? Math.round(h * 10) / 10 : null;
}
