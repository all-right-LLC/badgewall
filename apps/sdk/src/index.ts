/**
 * Badgewall SDK：在伺服器端抓一面牆、驗證簽章、輸出 HTML。
 * 和 badgewall.dev 的 /w/{id}.html 用同一份渲染程式（從 apps/web 打包進來），輸出完全相同。
 * 程式碼註解用繁體中文（公司規範）；對外的 README 和錯誤訊息用英文。
 */
import { renderWallHtml } from "../../web/src/lib/render-wall";
import { isSafeUrl } from "../../web/src/lib/url";
import type { Adapt, RenderBadge, Theme, WallSettings } from "../../web/src/lib/types";

export type { Adapt, Theme, WallSettings };

export const DEFAULT_BASE_URL = "https://badgewall.dev";

/** /w/{id}.json 的格式（version 1） */
export type WallData = {
	version: 1;
	id: string;
	name: string;
	settings: WallSettings;
	poweredBy: { text: string; href: string; rel: string } | null;
	badges: {
		id: string;
		kind: "image" | "shield" | "html";
		name: string;
		href: string | null;
		rel: string | null;
		image: { light: string; dark: string | null; width: number | null; height: number | null; adapt: Adapt } | null;
		html: string | null;
		text: string | null;
		height: number | null;
	}[];
	generatedAt: string;
};

export type Options = {
	/** Badgewall 站台網址，自架的人改成自己的。預設 https://badgewall.dev */
	baseUrl?: string;
	/** 這次嵌入的配色，蓋過牆的設定 */
	theme?: Theme;
	/**
	 * 站台的 Ed25519 公鑰（base64，到 {baseUrl}/api/public-key 取一次後寫死在設定裡）。
	 * 有設就一定驗證，驗證失敗就不使用這份資料。
	 */
	publicKey?: string;
	/** 記憶體快取秒數，預設 300 */
	cacheSeconds?: number;
	/** 請求逾時（毫秒），預設 5000 */
	timeoutMs?: number;
	/** 傳給 fetch 的額外選項（例如 Next.js 的 { next: { revalidate: 300 } }） */
	fetchOptions?: RequestInit & Record<string, unknown>;
	/** 自訂 fetch（測試或特殊執行環境用） */
	fetch?: typeof fetch;
};

export class BadgewallError extends Error {
	constructor(
		message: string,
		public code: "NOT_FOUND" | "HTTP" | "SIGNATURE" | "INVALID" | "NETWORK",
	) {
		super(message);
		this.name = "BadgewallError";
	}
}

const ID = /^[0-9a-zA-Z]{8,32}$/;

function b64ToBytes(s: string) {
	const bin = atob(s.trim());
	const out = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
	return out;
}

/** 驗證 Badgewall-Signature 標頭（對回應原始內容的 Ed25519 簽章） */
export async function verifySignature(body: string, header: string | null, publicKey: string): Promise<boolean> {
	const sig = /ed25519=([^;\s]+)/.exec(header ?? "")?.[1];
	if (!sig) return false;
	try {
		const key = await crypto.subtle.importKey("raw", b64ToBytes(publicKey), { name: "Ed25519" }, false, ["verify"]);
		return await crypto.subtle.verify({ name: "Ed25519" }, key, b64ToBytes(sig), new TextEncoder().encode(body));
	} catch {
		return false;
	}
}

/** 檢查資料格式和網址；不合格就丟出錯誤，整面牆都不用（避免被塞進奇怪的連結） */
export function validateWall(data: unknown): WallData {
	const w = data as WallData;
	if (!w || w.version !== 1 || typeof w.id !== "string" || !Array.isArray(w.badges) || typeof w.settings !== "object") throw new BadgewallError("Unexpected wall format", "INVALID");
	for (const b of w.badges) {
		if (b.href !== null && !isSafeUrl(b.href)) throw new BadgewallError(`Unsafe link in badge ${b.id}`, "INVALID");
		if (b.image && (!isSafeUrl(b.image.light) || (b.image.dark !== null && !isSafeUrl(b.image.dark)))) throw new BadgewallError(`Unsafe image in badge ${b.id}`, "INVALID");
		if (b.kind === "html" && typeof b.html !== "string") throw new BadgewallError(`Missing HTML in badge ${b.id}`, "INVALID");
	}
	if (w.poweredBy && !/^https?:\/\//.test(w.poweredBy.href)) throw new BadgewallError("Unsafe Powered by link", "INVALID");
	return w;
}

type CacheEntry = { at: number; data: WallData };
const cache = new Map<string, CacheEntry>();

/** 清掉記憶體快取（測試用） */
export function clearCache() {
	cache.clear();
}

function wallUrl(id: string, opts: Options) {
	const base = (opts.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
	return `${base}/w/${id}.json${opts.theme ? `?theme=${opts.theme}` : ""}`;
}

/**
 * 抓一面牆的資料。成功的結果在記憶體快取 cacheSeconds 秒；
 * 之後抓失敗（網路、簽章、格式）時沿用上一份成功的資料，完全沒有時才丟出錯誤。
 */
export async function getWall(id: string, opts: Options = {}): Promise<WallData> {
	if (!ID.test(id)) throw new BadgewallError(`Invalid wall id: ${id}`, "INVALID");
	const url = wallUrl(id, opts);
	const ttl = (opts.cacheSeconds ?? 300) * 1000;
	const hit = cache.get(url);
	if (hit && Date.now() - hit.at < ttl) return hit.data;
	try {
		const data = await fetchWall(url, opts);
		cache.set(url, { at: Date.now(), data });
		return data;
	} catch (e) {
		if (hit) return hit.data;
		throw e;
	}
}

async function fetchWall(url: string, opts: Options): Promise<WallData> {
	const f = opts.fetch ?? fetch;
	let res: Response;
	try {
		res = await f(url, { ...opts.fetchOptions, headers: { accept: "application/json", ...(opts.fetchOptions?.headers as Record<string, string> | undefined) }, signal: AbortSignal.timeout(opts.timeoutMs ?? 5000) });
	} catch (e) {
		throw new BadgewallError(`Could not reach Badgewall: ${(e as Error).message}`, "NETWORK");
	}
	if (res.status === 404) throw new BadgewallError("Wall not found", "NOT_FOUND");
	if (!res.ok) throw new BadgewallError(`Badgewall responded with ${res.status}`, "HTTP");
	const body = await res.text();
	if (opts.publicKey && !(await verifySignature(body, res.headers.get("badgewall-signature"), opts.publicKey))) {
		throw new BadgewallError("Signature verification failed", "SIGNATURE");
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(body);
	} catch {
		throw new BadgewallError("Invalid JSON", "INVALID");
	}
	return validateWall(parsed);
}

/** JSON 轉回渲染用的徽章（shields 徽章當成圖片，網址已經是絕對網址） */
function toRenderBadges(data: WallData): RenderBadge[] {
	return data.badges.map((b, position) => ({
		id: b.id,
		kind: b.kind === "html" ? "html" : "image",
		name: b.name,
		href: b.href,
		imgLight: b.image?.light ?? null,
		imgDark: b.image?.dark ?? null,
		width: b.image?.width ?? null,
		height: b.kind === "html" ? b.height : (b.image?.height ?? null),
		// JSON 的 rel 是完整屬性（含 noopener），渲染時會自己補
		rel:
			b.rel
				?.split(/\s+/)
				.filter((r) => r && r !== "noopener")
				.join(" ") || null,
		adapt: b.image?.adapt ?? "none",
		html: b.html,
		position,
		visible: true,
	}));
}

/** 把牆的資料轉成 HTML（和 /w/{id}.html 相同）。theme 可以再蓋過一次配色。 */
export function renderWall(data: WallData, opts: { theme?: Theme } = {}): string {
	const appUrl = data.poweredBy ? new URL(data.poweredBy.href).origin : DEFAULT_BASE_URL;
	return renderWallHtml({
		id: data.id,
		name: data.name,
		settings: { ...data.settings, ...(opts.theme ? { theme: opts.theme } : {}) },
		badges: toRenderBadges(data),
		appUrl,
		poweredBy: Boolean(data.poweredBy),
	});
}

/**
 * 最常用的一步：抓牆並輸出 HTML。失敗而且沒有快取時回傳空字串（不讓你的頁面壞掉），
 * 想自己處理錯誤就用 getWall + renderWall。
 */
export async function getWallHtml(id: string, opts: Options & { onError?: (e: unknown) => void } = {}): Promise<string> {
	try {
		return renderWall(await getWall(id, opts), { theme: opts.theme });
	} catch (e) {
		opts.onError?.(e);
		return "";
	}
}
