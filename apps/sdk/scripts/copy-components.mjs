// Astro 和 Svelte 元件照原始碼發布（由使用者的建置工具編譯）
import { cp, mkdir } from "node:fs/promises";

for (const dir of ["astro", "svelte"]) {
	await mkdir(new URL(`../dist/${dir}`, import.meta.url), { recursive: true });
	await cp(new URL(`../src/${dir}`, import.meta.url), new URL(`../dist/${dir}`, import.meta.url), { recursive: true });
}
