"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Badge, Wall, WallSettings } from "@/lib/model";
import { renderWallMarkdown } from "@/lib/render-wall";
import { HTML_STACKS, SDK_STACKS, sdkSnippets, snippets, type HtmlStack } from "@/lib/snippets";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock } from "./code-block";

const SDK_LABELS = { react: "React／Next.js", vue: "Vue／Nuxt", astro: "Astro", svelte: "SvelteKit", cli: "CLI" } as const;
const STACK_LABELS: Record<HtmlStack, string> = { next: "Next.js", astro: "Astro", php: "PHP", wordpress: "WordPress", node: "Node.js", python: "Python", url: "" };

/** 嵌入分頁：先選配色（會改到所有範例的網址），再依網站技術選範例 */
export function EmbedPanel({ wall, badges, appUrl, signed }: { wall: Wall; badges: Badge[]; appUrl: string; signed: boolean }) {
	const t = useTranslations("App.embed");
	const tt = useTranslations("App.appearance.themes");
	// wall：不帶參數，照牆的設定；其他值會加 ?theme=
	const [theme, setTheme] = useState<"wall" | WallSettings["theme"]>("wall");
	const s = snippets(appUrl, wall.id, wall.siteUrl, theme === "wall" ? null : theme);
	const sdk = sdkSnippets(appUrl, wall.id, theme === "wall" ? null : theme);
	const md = renderWallMarkdown({ id: wall.id, name: wall.name, settings: wall.settings, badges, appUrl, poweredBy: false });
	const code: Record<Exclude<HtmlStack, "url">, string> = { next: s.next, astro: s.astro, php: s.php, wordpress: s.wordpress, node: s.node, python: s.python };

	return (
		<div className="flex flex-col gap-4">
			<Card>
				<CardContent>
					<Field>
						<FieldLabel>{t("theme")}</FieldLabel>
						<Select value={theme} onValueChange={(v) => setTheme(v as typeof theme)}>
							<SelectTrigger className="w-full sm:w-72">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="wall">{t("themeWall", { current: tt(wall.settings.theme) })}</SelectItem>
								<SelectItem value="auto">{tt("auto")}</SelectItem>
								<SelectItem value="light">{tt("light")}</SelectItem>
								<SelectItem value="dark">{tt("dark")}</SelectItem>
							</SelectContent>
						</Select>
						<FieldDescription>{t("themeHint")}</FieldDescription>
					</Field>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						{t("htmlTitle")}
						<UiBadge>{t("recommended")}</UiBadge>
					</CardTitle>
					<CardDescription>{t("htmlBody")}</CardDescription>
				</CardHeader>
				<CardContent>
					<Tabs defaultValue="next">
						<TabsList className="h-auto flex-wrap">
							{HTML_STACKS.map((k) => (
								<TabsTrigger key={k} value={k}>
									{k === "url" ? t("otherStack") : STACK_LABELS[k]}
								</TabsTrigger>
							))}
						</TabsList>
						{HTML_STACKS.filter((k): k is Exclude<HtmlStack, "url"> => k !== "url").map((k) => (
							<TabsContent key={k} value={k}>
								<CodeBlock code={code[k]} label={t("copy")} />
							</TabsContent>
						))}
						<TabsContent value="url" className="flex flex-col gap-3">
							<CodeBlock code={s.htmlUrl} label={t("copy")} />
							<ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm text-muted-foreground">
								<li>{t("steps.fetch")}</li>
								<li>{t("steps.insert")}</li>
								<li>{t("steps.cache")}</li>
								<li>{t("steps.theme")}</li>
							</ol>
							<CodeBlock code={s.curl} label={t("copy")} />
						</TabsContent>
					</Tabs>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>{t("sdkTitle")}</CardTitle>
					<CardDescription>{t("sdkBody")}</CardDescription>
				</CardHeader>
				<CardContent>
					<Tabs defaultValue="react">
						<TabsList className="h-auto flex-wrap">
							{SDK_STACKS.map((k) => (
								<TabsTrigger key={k} value={k}>
									{SDK_LABELS[k]}
								</TabsTrigger>
							))}
						</TabsList>
						{SDK_STACKS.map((k) => (
							<TabsContent key={k} value={k}>
								<CodeBlock code={sdk[k]} label={t("copy")} />
								{k === "cli" && <p className="mt-2 text-sm text-muted-foreground">{t("cliBody")}</p>}
							</TabsContent>
						))}
					</Tabs>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>{t("scriptTitle")}</CardTitle>
					<CardDescription>{t("scriptBody")}</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-3">
					<CodeBlock code={s.script} label={t("copy")} />
					<p className="text-sm text-muted-foreground">{t("scriptTarget")}</p>
					<CodeBlock code={s.scriptTarget} label={t("copy")} />
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						{t("jsonTitle")}
						{signed && <UiBadge variant="outline">Ed25519</UiBadge>}
					</CardTitle>
					<CardDescription>{t("jsonBody")}</CardDescription>
				</CardHeader>
				<CardContent>
					<CodeBlock code={s.json} label={t("copy")} />
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>{t("readmeTitle")}</CardTitle>
					<CardDescription>{t("readmeBody")}</CardDescription>
				</CardHeader>
				<CardContent>
					<Tabs defaultValue="md">
						<TabsList>
							<TabsTrigger value="md">{t("markdown")}</TabsTrigger>
							<TabsTrigger value="svg">{t("svg")}</TabsTrigger>
						</TabsList>
						<TabsContent value="md">
							<CodeBlock code={md || s.markdownUrl} label={t("copy")} />
						</TabsContent>
						<TabsContent value="svg">
							<CodeBlock code={s.svg} label={t("copy")} />
						</TabsContent>
					</Tabs>
				</CardContent>
			</Card>
		</div>
	);
}
