/**
 * JSON 端點的 Ed25519 簽章：簽在回應本文的原始位元組上，簽章放在 Badgewall-Signature 標頭。
 * SIGNING_KEY 是 PKCS8 私鑰的 base64（scripts/generate-signing-key.mjs 產生）；沒設就不簽。
 */
let cached: { raw: string; key: CryptoKey; publicKey: string; kid: string } | null = null;

function b64(bytes: ArrayBuffer | Uint8Array) {
	const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
	let s = "";
	for (const b of u) s += String.fromCharCode(b);
	return btoa(s);
}

function unb64(s: string) {
	const bin = atob(s.trim());
	const u = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
	return u;
}

async function load(raw: string) {
	if (cached?.raw === raw) return cached;
	const key = await crypto.subtle.importKey("pkcs8", unb64(raw), { name: "Ed25519" }, true, ["sign"]);
	const jwk = (await crypto.subtle.exportKey("jwk", key)) as JsonWebKey;
	// 從私鑰 JWK 取公鑰（x），kid 用公鑰雜湊前 8 碼
	const publicKey = (jwk.x ?? "").replace(/-/g, "+").replace(/_/g, "/");
	const padded = publicKey + "=".repeat((4 - (publicKey.length % 4)) % 4);
	const digest = await crypto.subtle.digest("SHA-256", unb64(padded));
	const kid = b64(digest).replace(/[^a-zA-Z0-9]/g, "").slice(0, 8);
	cached = { raw, key, publicKey: padded, kid };
	return cached;
}

export async function sign(body: string, raw: string | undefined) {
	if (!raw) return null;
	const k = await load(raw);
	const sig = await crypto.subtle.sign({ name: "Ed25519" }, k.key, new TextEncoder().encode(body));
	return `ed25519=${b64(sig)}; kid=${k.kid}`;
}

export async function publicKeyInfo(raw: string | undefined) {
	if (!raw) return null;
	const k = await load(raw);
	return { alg: "Ed25519", kid: k.kid, publicKey: k.publicKey };
}
