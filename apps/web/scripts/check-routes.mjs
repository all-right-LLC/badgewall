// 檢查一個執行中的站台，各種網址的狀態碼對不對（不存在的路徑要回 404，不能是 500）。
// 用法：node scripts/check-routes.mjs http://localhost:8787
const base = (process.argv[2] ?? "http://localhost:8787").replace(/\/$/, "");

const expected = {
	200: ["/", "/docs", "/privacy", "/terms", "/report", "/zh-Hant", "/zh-Hans/docs", "/app/sign-in", "/badge/a-b-red.svg", "/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/favicon.ico", "/favicon.svg", "/og.png"],
	307: ["/app"],
	404: [
		"/this-page-does-not-exist", "/zh-Hant/nope", "/manifest.json", "/.env", "/env.js", "/config.json", "/swagger.json", "/api", "/api-docs", "/api/nope",
		"/wp-login.php", "/xmlrpc.php", "/a/b.php", "/x.y/docs", "/x.y/privacy", "/x.y/terms", "/x.y/report", "/zh-Hant/x.php", "/app/nope", "/w/nope.html", "/b/nope.svg",
	],
};

const results = await Promise.all(
	Object.entries(expected).flatMap(([want, paths]) =>
		paths.map(async (path) => {
			const got = await fetch(base + path, { redirect: "manual" }).then((r) => r.status, (e) => e.cause?.code ?? e.message);
			return { path, want, got: String(got) };
		}),
	),
);
const failed = results.filter((r) => r.got !== r.want);
for (const r of failed) console.error(`✘ ${r.path}：應該是 ${r.want}，實際是 ${r.got}`);
console.log(`${results.length - failed.length}／${results.length} 個網址正確`);
process.exit(failed.length ? 1 : 0);
