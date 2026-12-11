import { getTranslations } from "next-intl/server";
import { requireAdmin } from "@/server/auth";
import { config, getEnv } from "@/server/env";
import { getSiteSettings } from "@/server/site-settings";
import { openReports } from "@/server/admin";
import { ModerationSearch, ReportsPanel } from "@/components/console/moderation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SiteHeader } from "@/components/console/site-header";
import { SiteSettingsForm } from "@/components/console/site-settings-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export async function generateMetadata() {
	const t = await getTranslations("App.admin");
	return { title: t("title") };
}

/** 管理員的站台設定：可調整的存資料庫，環境變數的只顯示狀態 */
export default async function AdminPage() {
	await requireAdmin();
	const env = getEnv();
	const cfg = config(env);
	const t = await getTranslations("App.admin");
	const [settings, reports, users, walls] = await Promise.all([
		getSiteSettings(env),
		openReports(env),
		env.DB.prepare('SELECT COUNT(*) AS n FROM "user"').first<{ n: number }>(),
		env.DB.prepare("SELECT COUNT(*) AS n FROM wall").first<{ n: number }>(),
	]);
	const rows: [string, string][] = [
		["APP_URL", cfg.appUrl],
		["ADMIN_EMAIL", cfg.adminEmail || "—"],
		[t("env.signing"), env.SIGNING_KEY ? t("env.on") : t("env.off")],
		[t("env.email"), env.EMAIL && env.EMAIL_FROM ? t("env.on") : t("env.off")],
		[t("env.github"), env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET ? t("env.on") : t("env.off")],
		[t("env.safeBrowsing"), env.SAFE_BROWSING_KEY ? t("env.on") : t("env.off")],
		["Turnstile", cfg.turnstileSiteKey ? t("env.on") : t("env.off")],
		[t("env.users"), String(users?.n ?? 0)],
		[t("env.walls"), String(walls?.n ?? 0)],
	];
	return (
		<>
			<SiteHeader title={t("title")} />
			<Tabs defaultValue={reports.length ? "reports" : "settings"} className="flex max-w-4xl flex-col gap-4 p-4 lg:p-6">
				<TabsList>
					<TabsTrigger value="settings">{t("tabs.settings")}</TabsTrigger>
					<TabsTrigger value="reports">
						{t("tabs.reports")}
						{reports.length > 0 && <span className="ml-1 rounded-full bg-destructive px-1.5 text-xs text-white tabular-nums">{reports.length}</span>}
					</TabsTrigger>
					<TabsTrigger value="moderation">{t("tabs.moderation")}</TabsTrigger>
				</TabsList>
				<TabsContent value="reports">
					<ReportsPanel initial={reports} />
				</TabsContent>
				<TabsContent value="moderation">
					<ModerationSearch adminEmail={cfg.adminEmail} />
				</TabsContent>
				<TabsContent value="settings" className="flex flex-col gap-4">
				<SiteSettingsForm initial={settings} emailConfigured={Boolean(env.EMAIL && env.EMAIL_FROM)} />
				<Card>
					<CardHeader>
						<CardTitle>{t("env.title")}</CardTitle>
						<CardDescription>{t("env.body")}</CardDescription>
					</CardHeader>
					<CardContent>
						<dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
							{rows.map(([k, v]) => (
								<div key={k} className="contents">
									<dt className="text-muted-foreground">{k}</dt>
									<dd className="min-w-0 truncate font-mono text-xs leading-5">{v}</dd>
								</div>
							))}
						</dl>
					</CardContent>
				</Card>
				</TabsContent>
			</Tabs>
		</>
	);
}
