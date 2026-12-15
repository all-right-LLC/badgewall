import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// 預先產生的頁面直接從靜態檔回傳，不必每次請求都跑 Next.js 渲染（省 Workers CPU）。
// force-dynamic 的頁面和路由不受影響，照樣每次重新產生。
export default defineCloudflareConfig({
	incrementalCache: staticAssetsIncrementalCache,
	enableCacheInterception: true,
});
