import { wallJson, renderWallHtml, type RenderWall } from "../../web/src/lib/render-wall";
import type { RenderBadge } from "../../web/src/lib/types";

export const SETTINGS = { layout: "row", align: "center", gap: 12, height: 54, theme: "auto", poweredBy: true, speed: 40 } as const;

export function badge(over: Partial<RenderBadge>): RenderBadge {
	return { id: "b1", kind: "image", name: "Alpha", href: "https://a.example/p", imgLight: "https://a.example/l.svg", imgDark: null, width: 250, height: 54, rel: null, adapt: "none", html: null, position: 0, visible: true, ...over };
}

export function wall(badges: RenderBadge[], over: Partial<RenderWall> = {}): RenderWall {
	return { id: "wall123456", name: "W", settings: { ...SETTINGS }, badges, appUrl: "https://badgewall.dev", poweredBy: true, ...over };
}

/** 伺服器那邊實際的輸出，SDK 要和它一樣 */
export const server = { json: (w: RenderWall) => JSON.stringify(wallJson(w)), html: renderWallHtml };

/** 產生一把 Ed25519 金鑰並簽章 */
export async function signer() {
	const pair = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])) as CryptoKeyPair;
	const raw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
	const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
	return {
		publicKey: b64(raw),
		sign: async (body: string) => `ed25519=${b64(new Uint8Array(await crypto.subtle.sign({ name: "Ed25519" }, pair.privateKey, new TextEncoder().encode(body))))}; kid=test`,
	};
}

export function fakeFetch(handler: (url: string) => Response | Promise<Response>) {
	const calls: string[] = [];
	const f = (async (input: RequestInfo | URL) => {
		calls.push(String(input));
		return handler(String(input));
	}) as typeof fetch;
	return { fetch: f, calls };
}
