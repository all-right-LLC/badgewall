import { getEnv } from "@/server/env";
import { publicKeyInfo } from "@/server/embed/sign";

/** JSON 端點簽章用的公鑰，SDK 驗證用 */
export async function GET() {
	const info = await publicKeyInfo(getEnv().SIGNING_KEY);
	return Response.json(info ?? { alg: null, signed: false }, { headers: { "cache-control": "public, max-age=3600", "access-control-allow-origin": "*" } });
}
