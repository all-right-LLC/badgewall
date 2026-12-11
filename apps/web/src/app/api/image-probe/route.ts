import { isSafeUrl } from "@/lib/model";
import { error, requireUser } from "@/server/http";

/**
 * 讓控制台讀得到徽章圖片的像素：瀏覽器不能讀別的網域的圖片像素（canvas 會被汙染），
 * 所以由伺服器抓一份同源回傳，給新增徽章時判斷深淺色用。只開放登入的使用者，只抓公開 https 圖片。
 */
const MAX_BYTES = 1_000_000;

export async function GET(request: Request) {
	if (!(await requireUser())) return error(401, "UNAUTHORIZED");
	const url = new URL(request.url).searchParams.get("url") ?? "";
	if (!isSafeUrl(url)) return error(400, "URL_NOT_ALLOWED");
	let res: Response;
	try {
		res = await fetch(url, { headers: { "user-agent": "Badgewall (+https://badgewall.dev)", accept: "image/*" }, redirect: "follow", signal: AbortSignal.timeout(10_000) });
	} catch {
		return error(502, "FETCH_FAILED");
	}
	const type = res.headers.get("content-type")?.split(";")[0].trim() ?? "";
	if (!res.ok || !type.startsWith("image/")) return error(502, "NOT_AN_IMAGE");
	const declared = Number(res.headers.get("content-length") ?? 0);
	if (declared > MAX_BYTES) return error(413, "TOO_LARGE");
	const body = await res.arrayBuffer();
	if (body.byteLength > MAX_BYTES) return error(413, "TOO_LARGE");
	return new Response(body, {
		headers: {
			"content-type": type,
			"cache-control": "private, max-age=300",
			"x-content-type-options": "nosniff",
			// SVG 直接開這個網址也不能執行任何東西
			"content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:",
		},
	});
}
