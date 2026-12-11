/**
 * 網站和 Cloudflare Zaraz 同意管理之間的接線（只有建置時設了 NEXT_PUBLIC_ZARAZ=1 的正式站才會用到）。
 * Zaraz 的「Consent by region」工具決定誰要先問（歐盟、英國），橫幅由網站自己顯示。
 */

type ZarazConsent = {
	APIReady?: boolean;
	getAll: () => Record<string, boolean>;
	setAll: (granted: boolean) => void;
	sendQueuedEvents: () => void;
};

declare global {
	interface Window {
		zaraz?: { consent?: ZarazConsent };
		/** Zaraz 工具判斷這位訪客要先問、而且還沒選過時設成 true */
		__allrightConsentNeeded?: boolean;
	}
}

/** Zaraz 工具要顯示橫幅時觸發 */
export const CONSENT_NEEDED_EVENT = "allright:consent-needed";
/** 頁尾「Cookie 設定」重新打開橫幅 */
export const CONSENT_OPEN_EVENT = "allright:consent-open";

export const analyticsEnabled = process.env.NEXT_PUBLIC_ZARAZ === "1";

export function zarazConsent() {
	const consent = window.zaraz?.consent;
	return consent?.APIReady ? consent : undefined;
}

/** 把選擇存進 Zaraz（cookie `zaraz-consent`），同意時補送先前擋下的瀏覽事件 */
export function saveConsent(granted: boolean) {
	const consent = zarazConsent();
	if (!consent) return;
	consent.setAll(granted);
	if (granted) consent.sendQueuedEvents();
}
