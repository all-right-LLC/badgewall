"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { MailIcon } from "lucide-react";
import { authClient } from "@/lib/client/auth-client";
import { GitHubIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";

/** 登入方式：Email 驗證碼一定有；GitHub 可以連結或解除 */
export function SignInMethods({ email, githubEnabled }: { email: string; githubEnabled: boolean }) {
	const t = useTranslations("App.account");
	const tw = useTranslations("App.wall");
	// null：還在讀；false：沒連結；字串：Better Auth 帳號列的 id（解除連結要用這個，不是 GitHub 的使用者 ID）
	const [github, setGithub] = useState<string | false | null>(null);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		let alive = true;
		authClient.listAccounts().then((res) => {
			if (alive) setGithub(res.data?.find((a) => a.providerId === "github")?.id ?? false);
		});
		return () => {
			alive = false;
		};
	}, []);

	async function connect() {
		setBusy(true);
		const res = await authClient.linkSocial({ provider: "github", callbackURL: "/app/settings", errorCallbackURL: "/app/settings" });
		if (res.error) {
			setBusy(false);
			toast.error(tw("error"));
		}
	}

	async function disconnect() {
		if (!github) return;
		setBusy(true);
		const res = await authClient.unlinkAccount({ accountId: github });
		setBusy(false);
		if (res.error) return toast.error(tw("error"));
		setGithub(false);
		toast.success(tw("saved"));
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle>{t("connections")}</CardTitle>
				<CardDescription>{t("connectionsBody")}</CardDescription>
			</CardHeader>
			<CardContent className="flex flex-col divide-y">
				<div className="flex items-center gap-3 pb-3">
					<MailIcon className="size-5 text-muted-foreground" />
					<div className="min-w-0 flex-1">
						<div className="text-sm font-medium">{t("emailMethod")}</div>
						<div className="truncate text-xs text-muted-foreground">{email}</div>
					</div>
					<Badge variant="outline">{t("connected")}</Badge>
				</div>
				<div className="flex items-center gap-3 pt-3">
					<GitHubIcon className="size-5" />
					<div className="min-w-0 flex-1">
						<div className="text-sm font-medium">{t("github")}</div>
						{!githubEnabled && <div className="text-xs text-muted-foreground">{t("githubUnavailable")}</div>}
					</div>
					{github === null ? (
						<Spinner />
					) : github ? (
						<Button variant="outline" size="sm" onClick={disconnect} disabled={busy}>
							{busy && <Spinner />}
							{t("disconnect")}
						</Button>
					) : (
						<Button size="sm" onClick={connect} disabled={busy || !githubEnabled}>
							{busy && <Spinner />}
							{t("connect")}
						</Button>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
