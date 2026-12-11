import type { Env } from "./env";

/** 「名稱 <信箱>」拆成 Cloudflare Email Service 要的格式；只有信箱時原樣傳 */
export function parseAddress(value: string): string | { email: string; name: string } {
	const m = value.trim().match(/^(.*)<([^>]+)>$/);
	if (!m) return value.trim();
	const name = m[1].trim().replace(/^"|"$/g, "");
	return name ? { email: m[2].trim(), name } : m[2].trim();
}

/** 寄一封純文字信；沒有設寄信綁定時回傳 false */
export async function sendMail(env: Env, to: string, subject: string, text: string): Promise<boolean> {
	if (!env.EMAIL || !env.EMAIL_FROM) return false;
	await env.EMAIL.send({ to, from: parseAddress(env.EMAIL_FROM), subject, text });
	return true;
}
