"use client";

import type { Adapt } from "@/lib/model";
import { classifyPixels } from "@/lib/classify-pixels";

/** 透過同源代理載入圖片、畫到 canvas 讀像素，判斷缺少的深淺色要怎麼補。失敗就回傳 none（不處理）。 */
export async function detectAdapt(url: string): Promise<Adapt> {
	try {
		const res = await fetch(`/api/image-probe?url=${encodeURIComponent(url)}`);
		if (!res.ok) return "none";
		const objectUrl = URL.createObjectURL(await res.blob());
		try {
			const img = new Image();
			img.decoding = "async";
			img.src = objectUrl;
			await img.decode();
			const w0 = img.naturalWidth || 250;
			const h0 = img.naturalHeight || 54;
			const scale = Math.min(1, 240 / w0);
			const w = Math.max(1, Math.round(w0 * scale));
			const h = Math.max(1, Math.round(h0 * scale));
			const canvas = document.createElement("canvas");
			canvas.width = w;
			canvas.height = h;
			const ctx = canvas.getContext("2d", { willReadFrequently: true });
			if (!ctx) return "none";
			ctx.drawImage(img, 0, 0, w, h);
			return classifyPixels(ctx.getImageData(0, 0, w, h).data, w, h);
		} finally {
			URL.revokeObjectURL(objectUrl);
		}
	} catch {
		return "none";
	}
}
