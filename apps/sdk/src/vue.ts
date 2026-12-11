/**
 * Vue／Nuxt 元件：<Badgewall id="…" />。async setup，在伺服器端渲染時就抓好 HTML。
 * Nuxt 的頁面本來就包在 <Suspense> 裡；純 Vue SSR 需要自己包一層 <Suspense>。
 */
import { defineComponent, h, type PropType } from "vue";
import { getWallHtml, type Theme } from "./index";

export const Badgewall = defineComponent({
	name: "Badgewall",
	props: {
		id: { type: String, required: true },
		theme: { type: String as PropType<Theme>, default: undefined },
		baseUrl: { type: String, default: undefined },
		publicKey: { type: String, default: undefined },
		cacheSeconds: { type: Number, default: undefined },
	},
	async setup(props) {
		const html = await getWallHtml(props.id, { theme: props.theme, baseUrl: props.baseUrl, publicKey: props.publicKey, cacheSeconds: props.cacheSeconds });
		return () => (html ? h("div", { innerHTML: html }) : null);
	},
});

export default Badgewall;
