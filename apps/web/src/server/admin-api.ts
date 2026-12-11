import { getSession, isAdminEmail } from "./auth";
import { error, sameOrigin } from "./http";

/** 管理員 API 的共用檢查：登入、是管理員、同源（寫入時） */
export async function adminGuard(request: Request, write = false) {
	if (write && !sameOrigin(request)) return { response: error(403, "BAD_ORIGIN") } as const;
	const session = await getSession();
	if (!session || !isAdminEmail(session.user.email)) return { response: error(403, "FORBIDDEN") } as const;
	return { session } as const;
}
