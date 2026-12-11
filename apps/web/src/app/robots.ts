import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// 不封鎖 AI 爬蟲；控制台和 API 不必索引
export default function robots(): MetadataRoute.Robots {
	return { rules: [{ userAgent: "*", allow: "/", disallow: ["/app", "/api/"] }], sitemap: `${site.url}/sitemap.xml` };
}
