const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** 隨機 base62 ID（牆的公開 ID 用 12 字，約 71 bits） */
export function randomId(length = 12): string {
	const bytes = crypto.getRandomValues(new Uint8Array(length * 2));
	let out = "";
	for (const b of bytes) {
		// 248 = 62*4，捨棄超過的值避免偏差
		if (b < 248) out += ALPHABET[b % 62];
		if (out.length === length) return out;
	}
	return out + randomId(length - out.length);
}

export const ID_PATTERN = /^[0-9a-zA-Z]{8,32}$/;
