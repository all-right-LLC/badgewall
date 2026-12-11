"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Turnstile } from "@/components/turnstile";

export function ReportForm({ wallId, turnstileSiteKey }: { wallId: string; turnstileSiteKey: string | null }) {
	const t = useTranslations("Report");
	const [wall, setWall] = useState(wallId);
	const [reason, setReason] = useState("");
	const [contact, setContact] = useState("");
	const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
	const [captcha, setCaptcha] = useState<string | null>(null);
	const [captchaKey, setCaptchaKey] = useState(0);

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		setState("busy");
		const res = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ wallId: wall.trim(), reason, contact: contact || undefined, turnstile: captcha ?? undefined }) });
		setState(res.ok ? "done" : "error");
		if (!res.ok && turnstileSiteKey) {
			setCaptcha(null);
			setCaptchaKey((k) => k + 1);
		}
	}

	if (state === "done") return <p className="mt-8 rounded-3xl border border-line bg-surface p-6 font-bold text-ink">{t("thanks")}</p>;
	const input = "mt-1.5 w-full rounded-2xl border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-brand";
	return (
		<form onSubmit={submit} className="mt-8 flex flex-col gap-5">
			<label className="font-bold text-ink">
				{t("wall")}
				<input className={`${input} font-mono`} required value={wall} onChange={(e) => setWall(e.target.value)} pattern="[0-9a-zA-Z]{8,32}" />
			</label>
			<label className="font-bold text-ink">
				{t("reason")}
				<textarea className={input} required minLength={5} maxLength={2000} rows={5} value={reason} onChange={(e) => setReason(e.target.value)} />
			</label>
			<label className="font-bold text-ink">
				{t("contact")}
				<input className={input} type="email" value={contact} onChange={(e) => setContact(e.target.value)} />
			</label>
			{turnstileSiteKey && <Turnstile key={captchaKey} siteKey={turnstileSiteKey} onToken={setCaptcha} />}
			{state === "error" && <p className="text-sm font-bold text-dot">{t("error")}</p>}
			<button type="submit" disabled={state === "busy" || (Boolean(turnstileSiteKey) && !captcha)} className="h-13 rounded-2xl bg-ink px-6 font-extrabold text-paper disabled:opacity-60">
				{t("submit")}
			</button>
		</form>
	);
}
