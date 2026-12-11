"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { ExternalLinkIcon, MoonIcon, SunIcon } from "lucide-react";
import type { Badge, Wall } from "@/lib/model";
import { renderWallHtml } from "@/lib/render-wall";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "./site-header";
import { BadgeTable } from "./badge-table";
import { AppearanceForm } from "./appearance-form";
import { EmbedPanel } from "./embed-panel";
import { WallSettingsForm } from "./wall-settings";
import { RequestsChart } from "./requests-chart";

export type EditorProps = {
	wall: Wall;
	badges: Badge[];
	series: { day: string; requests: number }[];
	appUrl: string;
	maxBadges: number;
	poweredByForced: boolean;
	signed: boolean;
};

/** 一面牆的編輯頁：左邊分頁（徽章、外觀、嵌入、設定），右邊即時預覽 */
export function WallEditor(props: EditorProps) {
	const t = useTranslations("App.wall");
	const tn = useTranslations("App.nav");
	const [wall, setWall] = useState(props.wall);
	const [badges, setBadges] = useState(props.badges);
	// router.refresh() 帶來新的伺服器資料時，覆蓋本地的樂觀更新
	const [synced, setSynced] = useState({ wall: props.wall, badges: props.badges });
	if (synced.wall !== props.wall || synced.badges !== props.badges) {
		setSynced({ wall: props.wall, badges: props.badges });
		setWall(props.wall);
		setBadges(props.badges);
	}
	const requests30 = props.series.slice(-30).reduce((s, d) => s + d.requests, 0);
	const broken = badges.filter((b) => b.health === "broken").length;

	return (
		<>
			<SiteHeader
				title={
					<span className="flex items-center gap-2">
						<Link href="/app" className="text-muted-foreground hover:text-foreground">
							{tn("walls")}
						</Link>
						<span className="text-muted-foreground">/</span>
						<span className="truncate">{wall.name}</span>
					</span>
				}
			>
				{wall.siteUrl && (
					<Button variant="ghost" size="sm" asChild className="hidden sm:flex">
						<a href={wall.siteUrl} target="_blank" rel="noopener">
							<ExternalLinkIcon />
							{wall.siteUrl.replace(/^https:\/\//, "").replace(/\/$/, "")}
						</a>
					</Button>
				)}
			</SiteHeader>
			<div className="@container/main flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6">
				<div className="flex flex-wrap items-center gap-2 px-4 text-sm text-muted-foreground lg:px-6">
					<UiBadge variant="outline" className="font-mono">
						{wall.id}
					</UiBadge>
					<span>{t("requests30", { count: requests30 })}</span>
					{broken > 0 && <UiBadge variant="destructive">{t("health.broken")}: {broken}</UiBadge>}
				</div>
				{wall.hidden && <p className="mx-4 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive lg:mx-6">{t("hiddenByAdmin")}</p>}
				<div className="grid gap-4 px-4 lg:px-6 @5xl/main:grid-cols-[minmax(0,1fr)_minmax(340px,0.8fr)] @5xl/main:items-start md:gap-6">
					<Tabs defaultValue="badges" className="min-w-0 gap-4">
						<TabsList>
							<TabsTrigger value="badges">
								{t("tabs.badges")}
								<span className="ml-1 rounded-full bg-muted-foreground/15 px-1.5 text-xs tabular-nums">{badges.length}</span>
							</TabsTrigger>
							<TabsTrigger value="appearance">{t("tabs.appearance")}</TabsTrigger>
							<TabsTrigger value="embed">{t("tabs.embed")}</TabsTrigger>
							<TabsTrigger value="settings">{t("tabs.settings")}</TabsTrigger>
						</TabsList>
						<TabsContent value="badges">
							<BadgeTable wallId={wall.id} badges={badges} setBadges={setBadges} appUrl={props.appUrl} maxBadges={props.maxBadges} />
						</TabsContent>
						<TabsContent value="appearance">
							<AppearanceForm wall={wall} setWall={setWall} poweredByForced={props.poweredByForced} />
						</TabsContent>
						<TabsContent value="embed">
							<EmbedPanel wall={wall} badges={badges} appUrl={props.appUrl} signed={props.signed} />
						</TabsContent>
						<TabsContent value="settings">
							<WallSettingsForm wall={wall} badgeCount={badges.length} appUrl={props.appUrl} />
						</TabsContent>
					</Tabs>
					<div className="flex min-w-0 flex-col gap-4 @5xl/main:sticky @5xl/main:top-4">
						<WallPreview wall={wall} badges={badges} appUrl={props.appUrl} poweredByForced={props.poweredByForced} />
					</div>
				</div>
				<div className="px-4 lg:px-6">
					<RequestsChart data={props.series} />
				</div>
			</div>
		</>
	);
}

export function WallPreview({ wall, badges, appUrl, poweredByForced }: { wall: Wall; badges: Badge[]; appUrl: string; poweredByForced: boolean }) {
	const t = useTranslations("App.wall");
	const [mode, setMode] = useState<"light" | "dark">("light");
	// 預覽時把「跟著訪客」換成目前選的深淺色
	const theme = wall.settings.theme === "auto" ? mode : wall.settings.theme;
	const html = renderWallHtml({ id: wall.id, name: wall.name, settings: { ...wall.settings, theme }, badges, appUrl, poweredBy: poweredByForced || wall.settings.poweredBy });
	const visible = badges.some((b) => b.visible);
	return (
		<Card className="overflow-hidden pb-0">
			<CardHeader>
				<CardTitle>{t("preview")}</CardTitle>
				<CardAction>
					<ToggleGroup type="single" size="sm" variant="outline" value={mode} onValueChange={(v) => v && setMode(v as "light" | "dark")}>
						<ToggleGroupItem value="light" aria-label={t("previewLight")}>
							<SunIcon />
						</ToggleGroupItem>
						<ToggleGroupItem value="dark" aria-label={t("previewDark")}>
							<MoonIcon />
						</ToggleGroupItem>
					</ToggleGroup>
				</CardAction>
			</CardHeader>
			<CardContent className={`min-h-40 border-t px-6 py-8 ${mode === "dark" ? "bg-[#111318] text-white" : "bg-white text-neutral-900"}`}>
				{visible ? <div dangerouslySetInnerHTML={{ __html: html }} /> : <p className="py-8 text-center text-sm text-neutral-500">{t("previewEmpty")}</p>}
			</CardContent>
		</Card>
	);
}
