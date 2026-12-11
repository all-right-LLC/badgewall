/**
 * 渲染牆需要的型別（純 TypeScript、不依賴 zod）：SDK 會打包 render-wall.ts，型別也要能獨立發布。
 * model.ts 的 zod schema 推導出的型別必須和這裡一致（model.ts 裡有編譯期檢查）。
 */
export type Layout = "row" | "grid" | "marquee";
export type Align = "start" | "center" | "end";
export type Theme = "auto" | "light" | "dark";
export type Adapt = "none" | "invert-dark" | "invert-light";

export type WallSettings = {
	layout: Layout;
	align: Align;
	gap: number;
	/** 徽章高度（px）；0 表示用原始尺寸 */
	height: number;
	theme: Theme;
	poweredBy: boolean;
	/** 跑馬燈一圈的秒數 */
	speed: number;
};

/** 渲染一個徽章需要的欄位 */
export type RenderBadge = {
	id: string;
	kind: "image" | "shield" | "html";
	name: string;
	href: string | null;
	imgLight: string | null;
	imgDark: string | null;
	width: number | null;
	height: number | null;
	rel: string | null;
	adapt: Adapt;
	html: string | null;
	position: number;
	visible: boolean;
};
