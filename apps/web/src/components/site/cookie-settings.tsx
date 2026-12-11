"use client";

import { CONSENT_OPEN_EVENT } from "@/lib/consent";

/** 頁尾的「Cookie 設定」，重新打開同意橫幅 */
export function CookieSettings({ label }: { label: string }) {
	return (
		<button type="button" onClick={() => document.dispatchEvent(new Event(CONSENT_OPEN_EVENT))} className="hover:text-ink">
			{label}
		</button>
	);
}
