import { getCloudflareContext } from "@opennextjs/cloudflare";
import { handleEmbed } from "@/server/embed/handler";
import type { Env } from "@/server/env";

// 正式環境由 worker.ts 先攔下嵌入端點；這個 route 讓 next dev 也能用
export async function GET(request: Request) {
	const { env, ctx } = getCloudflareContext();
	return handleEmbed(request, env as Env, ctx as ExecutionContext);
}
export const OPTIONS = GET;
