/** 網址檢查（不依賴 zod，SDK 也會打包這個檔） */

/** 只接受 https、沒有帳密、不是 IP 或本機的網址 */
export function isSafeUrl(value: string) {
	if (value.length > 2048) return false;
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	if (url.protocol !== "https:") return false;
	if (url.username || url.password) return false;
	const host = url.hostname.toLowerCase();
	if (!host.includes(".") || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return false;
	if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.startsWith("[")) return false;
	return true;
}
