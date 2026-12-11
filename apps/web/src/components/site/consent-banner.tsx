"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { CONSENT_NEEDED_EVENT, CONSENT_OPEN_EVENT, saveConsent } from "@/lib/consent";

/** 頁面底部的小橫幅，不擋畫面。Zaraz 說這位訪客要先問（歐盟、英國），或點了頁尾「Cookie 設定」時出現 */
export function ConsentBanner() {
	const t = useTranslations("Consent");
	const [open, setOpen] = useState(false);

	useEffect(() => {
		const show = () => setOpen(true);
		// Zaraz 工具可能在元件掛上之前就跑過了
		if (window.__allrightConsentNeeded) show();
		document.addEventListener(CONSENT_NEEDED_EVENT, show);
		document.addEventListener(CONSENT_OPEN_EVENT, show);
		return () => {
			document.removeEventListener(CONSENT_NEEDED_EVENT, show);
			document.removeEventListener(CONSENT_OPEN_EVENT, show);
		};
	}, []);

	if (!open) return null;

	const choose = (granted: boolean) => {
		saveConsent(granted);
		window.__allrightConsentNeeded = false;
		setOpen(false);
	};

	return (
		<section
			aria-label={t("label")}
			className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-3xl flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-lg sm:inset-x-6 sm:bottom-6 sm:flex-row sm:items-center sm:p-6"
		>
			<p className="flex-1 text-[15px] leading-relaxed text-ink/85">
				{t.rich("text", {
					link: (chunks) => (
						<Link href="/privacy" className="font-bold text-brand underline underline-offset-4">
							{chunks}
						</Link>
					),
				})}
			</p>
			{/* 拒絕和接受一樣容易 */}
			<div className="flex shrink-0 gap-2">
				<button type="button" onClick={() => choose(false)} className="flex-1 rounded-full border border-line px-5 py-2 text-sm font-bold text-ink hover:bg-ink/5">
					{t("reject")}
				</button>
				<button type="button" onClick={() => choose(true)} className="flex-1 rounded-full bg-brand px-5 py-2 text-sm font-bold text-on-brand hover:opacity-90">
					{t("accept")}
				</button>
			</div>
		</section>
	);
}
