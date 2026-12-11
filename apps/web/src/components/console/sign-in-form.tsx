"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { authClient } from "@/lib/client/auth-client";
import { GitHubIcon } from "@/components/icons";
import { Turnstile } from "@/components/turnstile";

function errorKey(code: string | undefined, status?: number) {
	// GitHub 登入失敗時，Better Auth 把錯誤放在網址的 ?error=（大小寫、格式不一定）
	const c = (code ?? "").toUpperCase();
	if (c.includes("REGISTRATION_CLOSED")) return "closed";
	if (c.includes("ACCOUNT_SUSPENDED")) return "suspended";
	if (c.includes("EMAIL_NOT_FOUND") || c.includes("EMAIL_IS_MISSING")) return "githubNoEmail";
	if (c.includes("CAPTCHA") || c.includes("VERIFICATION_FAILED") || c.includes("MISSING_RESPONSE")) return "captcha";
	if (status === 429) return "tooMany";
	if (code === "INVALID_OTP" || code === "OTP_EXPIRED" || code === "TOO_MANY_ATTEMPTS") return "invalidCode";
	return "failed";
}

export function SignInForm({ methods, devHint, initialError, turnstileSiteKey }: { methods: { github: boolean; email: boolean }; devHint: boolean; initialError: string | null; turnstileSiteKey: string | null }) {
	const t = useTranslations("Auth");
	const router = useRouter();
	const [email, setEmail] = useState("");
	const [otp, setOtp] = useState("");
	const [step, setStep] = useState<"email" | "code">("email");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(initialError ? errorKey(initialError) : null);
	// Turnstile 權杖只能用一次：每寄一次就換 key 重新掛載驗證框
	const [captcha, setCaptcha] = useState<string | null>(null);
	const [captchaKey, setCaptchaKey] = useState(0);
	const needCaptcha = Boolean(turnstileSiteKey);

	async function sendCode(e?: React.FormEvent) {
		e?.preventDefault();
		setBusy(true);
		setError(null);
		const res = await authClient.emailOtp.sendVerificationOtp({ email, type: "sign-in" }, captcha ? { headers: { "x-captcha-response": captcha } } : undefined);
		setBusy(false);
		if (needCaptcha) {
			setCaptcha(null);
			setCaptchaKey((k) => k + 1);
		}
		if (res.error) return setError(errorKey(res.error.code ?? res.error.message, res.error.status));
		setStep("code");
	}

	async function verify(e: React.FormEvent) {
		e.preventDefault();
		setBusy(true);
		setError(null);
		const res = await authClient.signIn.emailOtp({ email, otp: otp.trim() });
		if (res.error) {
			setBusy(false);
			return setError(errorKey(res.error.message ?? res.error.code, res.error.status));
		}
		router.replace("/app");
		router.refresh();
	}

	return (
		<Card>
			<CardHeader className="text-center">
				<CardTitle className="text-xl">{t("title")}</CardTitle>
				<CardDescription>{step === "email" ? t("subtitle") : t("codeSent", { email })}</CardDescription>
			</CardHeader>
			<CardContent>
				{step === "email" ? (
					<form onSubmit={sendCode}>
						<FieldGroup>
							{methods.github && (
								<>
									<Field>
										<Button variant="outline" type="button" onClick={() => authClient.signIn.social({ provider: "github", callbackURL: "/app", errorCallbackURL: "/app/sign-in" })}>
											<GitHubIcon />
											{t("github")}
										</Button>
									</Field>
									<FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">{t("or")}</FieldSeparator>
								</>
							)}
							<Field>
								<FieldLabel htmlFor="email">{t("email")}</FieldLabel>
								<Input id="email" type="email" autoComplete="email" placeholder={t("emailPlaceholder")} required value={email} onChange={(e) => setEmail(e.target.value)} />
							</Field>
							{needCaptcha && <Turnstile key={captchaKey} siteKey={turnstileSiteKey!} onToken={setCaptcha} />}
							{error && <p className="text-sm text-destructive">{t(error)}</p>}
							<Field>
								<Button type="submit" disabled={busy || (needCaptcha && !captcha)}>
									{busy && <Spinner />}
									{t("sendCode")}
								</Button>
								{devHint && <FieldDescription className="text-center">{t("devHint")}</FieldDescription>}
							</Field>
						</FieldGroup>
					</form>
				) : (
					<form onSubmit={verify}>
						<FieldGroup>
							<Field>
								<FieldLabel htmlFor="otp">{t("code")}</FieldLabel>
								<Input id="otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]*" maxLength={6} required autoFocus value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} className="text-center font-mono text-lg tracking-[0.5em]" />
							</Field>
							{error && <p className="text-sm text-destructive">{t(error)}</p>}
							<Field>
								<Button type="submit" disabled={busy || otp.length < 6}>
									{busy && <Spinner />}
									{t("verify")}
								</Button>
								<div className="flex justify-between text-sm">
									<button type="button" className="text-muted-foreground underline-offset-4 hover:underline" onClick={() => (setStep("email"), setOtp(""), setError(null))}>
										{t("back")}
									</button>
									<button type="button" className="text-muted-foreground underline-offset-4 hover:underline disabled:opacity-50" onClick={() => (needCaptcha ? (setStep("email"), setOtp("")) : sendCode())} disabled={busy}>
										{t("resend")}
									</button>
								</div>
							</Field>
						</FieldGroup>
					</form>
				)}
			</CardContent>
			<p className="px-6 pb-6 text-center text-xs text-balance text-muted-foreground">
				{t.rich("legal", {
					terms: (chunks) => (
						<Link href="/terms" className="underline underline-offset-4">
							{chunks}
						</Link>
					),
					privacy: (chunks) => (
						<Link href="/privacy" className="underline underline-offset-4">
							{chunks}
						</Link>
					),
				})}
			</p>
		</Card>
	);
}
