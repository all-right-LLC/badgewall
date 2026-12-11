// OpenNext 在建置時產生這個模組；乾淨的 checkout 還沒有。
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import handler from "./.open-next/worker.js";
import { handleEmbed, isEmbedPath } from "./src/server/embed/handler";
import { runHealthChecks } from "./src/server/health";
import { cleanupAuthData } from "./src/server/cleanup";
import type { Env } from "./src/server/env";

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext) {
		// 嵌入端點要快：不經過 Next.js
		const url = new URL(request.url);
		// www 一律轉到不帶 www 的網址（綁了 www 子網域時才會進來）
		if (url.hostname.startsWith("www.")) {
			url.hostname = url.hostname.slice(4);
			return Response.redirect(url.toString(), 301);
		}
		if (isEmbedPath(url.pathname)) return handleEmbed(request, env, ctx);
		return handler.fetch(request, env, ctx);
	},
	async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
		ctx.waitUntil(runHealthChecks(env));
		ctx.waitUntil(cleanupAuthData(env));
	},
} satisfies ExportedHandler<Env>;
