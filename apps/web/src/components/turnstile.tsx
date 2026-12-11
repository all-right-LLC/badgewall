"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = { render: (el: HTMLElement, opts: Record<string, unknown>) => string; remove: (id: string) => void };
declare global {
	interface Window {
		turnstile?: TurnstileApi;
	}
}

let loading: Promise<void> | null = null;
function loadScript() {
	if (window.turnstile) return Promise.resolve();
	loading ??= new Promise((resolve, reject) => {
		const s = document.createElement("script");
		s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
		s.async = true;
		s.onload = () => resolve();
		s.onerror = () => reject(new Error("turnstile"));
		document.head.appendChild(s);
	});
	return loading;
}

/** Cloudflare Turnstile 驗證框。權杖只能用一次，用完要換 key 重新掛載。 */
export function Turnstile({ siteKey, onToken, theme = "auto" }: { siteKey: string; onToken: (token: string | null) => void; theme?: "auto" | "light" | "dark" }) {
	const ref = useRef<HTMLDivElement>(null);
	const cb = useRef(onToken);
	useEffect(() => {
		cb.current = onToken;
	});
	useEffect(() => {
		let id: string | null = null;
		let cancelled = false;
		loadScript()
			.then(() => {
				if (cancelled || !ref.current || !window.turnstile) return;
				id = window.turnstile.render(ref.current, {
					sitekey: siteKey,
					theme,
					callback: (token: string) => cb.current(token),
					"expired-callback": () => cb.current(null),
					"error-callback": () => cb.current(null),
				});
			})
			.catch(() => cb.current(null));
		return () => {
			cancelled = true;
			if (id && window.turnstile) window.turnstile.remove(id);
		};
	}, [siteKey, theme]);
	return <div ref={ref} className="flex min-h-[65px] justify-center" />;
}
