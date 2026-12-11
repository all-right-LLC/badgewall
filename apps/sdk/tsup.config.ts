import { defineConfig } from "tsup";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
	entry: { index: "src/index.ts", react: "src/react.tsx", vue: "src/vue.ts", cli: "src/cli-bin.ts" },
	format: ["esm"],
	dts: { entry: { index: "src/index.ts", react: "src/react.tsx", vue: "src/vue.ts" } },
	splitting: true,
	clean: true,
	target: "es2022",
	platform: "neutral",
	external: ["react", "react/jsx-runtime", "vue", "node:fs/promises"],
	// CLI 的 --version 用
	define: { __VERSION__: JSON.stringify(pkg.version) },
	esbuildOptions(o) {
		o.jsx = "automatic";
	},
	onSuccess: "node scripts/add-shebang.mjs",
});
