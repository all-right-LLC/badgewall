import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export default createMiddleware(routing);

// 只處理落地頁和文件；控制台、API、嵌入端點、靜態檔不經過
export const config = {
	matcher: ["/((?!api|app(?:/|$)|w/|b/|badge/|_next|_vercel|.*\\..*).*)"],
};
