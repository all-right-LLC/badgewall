import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
	allowedDevOrigins: ["127.0.0.1"],
	async headers() {
		return [
			{
				source: "/app/:path*",
				headers: [
					{ key: "X-Frame-Options", value: "DENY" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
				],
			},
		];
	},
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);

// 開發時讓 getCloudflareContext() 拿得到本機的 D1 等綁定
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
initOpenNextCloudflareForDev();
