import type { Env } from "./env";

/**
 * Google Safe Browsing 檢查（有設 SAFE_BROWSING_KEY 才查）。查不到或出錯都放行，只擋明確列為惡意的網址。
 */
export async function unsafeUrls(env: Env, urls: string[]): Promise<string[]> {
	const list = [...new Set(urls.filter(Boolean))];
	if (!env.SAFE_BROWSING_KEY || !list.length) return [];
	try {
		const res = await fetch(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(env.SAFE_BROWSING_KEY)}`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				client: { clientId: "badgewall", clientVersion: "1.0.0" },
				threatInfo: {
					threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE", "POTENTIALLY_HARMFUL_APPLICATION"],
					platformTypes: ["ANY_PLATFORM"],
					threatEntryTypes: ["URL"],
					threatEntries: list.map((url) => ({ url })),
				},
			}),
		});
		if (!res.ok) return [];
		const data = (await res.json()) as { matches?: { threat: { url: string } }[] };
		return [...new Set((data.matches ?? []).map((m) => m.threat.url))];
	} catch {
		return [];
	}
}
