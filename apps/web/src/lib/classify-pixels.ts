import type { Adapt } from "./model";

/**
 * 依像素判斷徽章適合哪種背景（純函式，好測試）：
 * - 邊緣大多不透明：徽章自帶背景，深淺色都能看 → none
 * - 透明的地方很少：同上 → none
 * - 透明底、內容偏暗（黑字等）：淺色頁面好看，深色頁面要反轉 → invert-dark
 * - 透明底、內容偏亮（白字等）：深色頁面好看，淺色頁面要反轉 → invert-light
 * - 介於中間（彩色為主）：反轉反而怪 → none
 */
export function classifyPixels(data: Uint8ClampedArray | number[], width: number, height: number): Adapt {
	const px = (x: number, y: number) => (y * width + x) * 4;
	let border = 0;
	let borderOpaque = 0;
	let transparent = 0;
	let lumSum = 0;
	let alphaSum = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const i = px(x, y);
			const a = data[i + 3] / 255;
			const edge = x < 2 || y < 2 || x >= width - 2 || y >= height - 2;
			if (edge) {
				border++;
				if (a > 0.8) borderOpaque++;
			}
			if (a < 0.12) {
				transparent++;
				continue;
			}
			// 相對亮度（sRGB 近似）
			const lum = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
			lumSum += lum * a;
			alphaSum += a;
		}
	}
	const total = width * height;
	if (!total || !alphaSum) return "none";
	if (border && borderOpaque / border > 0.5) return "none";
	if (transparent / total < 0.25) return "none";
	const lum = lumSum / alphaSum;
	if (lum < 0.42) return "invert-dark";
	if (lum > 0.72) return "invert-light";
	return "none";
}
