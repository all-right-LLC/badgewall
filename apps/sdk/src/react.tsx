/**
 * React／Next.js 伺服器元件：<Badgewall id="…" />。在伺服器端抓好 HTML 再輸出，
 * 目錄站的爬蟲在頁面原始碼就看得到連結。失敗時什麼都不輸出，不影響頁面。
 */
import { getWallHtml, type Options } from "./index";

export type BadgewallProps = Options & {
	id: string;
	className?: string;
	onError?: (e: unknown) => void;
};

export async function Badgewall({ id, className, ...opts }: BadgewallProps) {
	const html = await getWallHtml(id, opts);
	if (!html) return null;
	return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default Badgewall;
