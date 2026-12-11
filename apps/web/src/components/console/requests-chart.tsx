"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import { useIsMobile } from "@/hooks/use-mobile";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** dashboard-01 的互動面積圖，改成每天的嵌入請求數 */
export function RequestsChart({ data, title, description }: { data: { day: string; requests: number }[]; title?: string; description?: string }) {
	const t = useTranslations("App.overview");
	const locale = useLocale();
	const isMobile = useIsMobile();
	// 沒選過時，手機預設 7 天、其他 90 天
	const [picked, setRange] = React.useState<string | null>(null);
	const range = picked ?? (isMobile ? "7" : "90");

	const config = { requests: { label: t("requestsLabel"), color: "var(--chart-1)" } } satisfies ChartConfig;
	const filtered = data.slice(-Number(range));
	const fmt = (value: string) => new Date(`${value}T00:00:00Z`).toLocaleDateString(locale, { month: "short", day: "numeric", timeZone: "UTC" });
	const empty = filtered.every((d) => d.requests === 0);
	const ranges = [
		["90", t("range90")],
		["30", t("range30")],
		["7", t("range7")],
	] as const;

	return (
		<Card className="@container/card">
			<CardHeader>
				<CardTitle>{title ?? t("chartTitle")}</CardTitle>
				<CardDescription>{description ?? t("chartBody")}</CardDescription>
				<CardAction>
					<ToggleGroup type="single" value={range} onValueChange={(v) => v && setRange(v)} variant="outline" className="hidden *:data-[slot=toggle-group-item]:px-4! @[767px]/card:flex">
						{ranges.map(([v, label]) => (
							<ToggleGroupItem key={v} value={v}>
								{label}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
					<Select value={range} onValueChange={setRange}>
						<SelectTrigger className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden" size="sm" aria-label={t("chartTitle")}>
							<SelectValue />
						</SelectTrigger>
						<SelectContent className="rounded-xl">
							{ranges.map(([v, label]) => (
								<SelectItem key={v} value={v} className="rounded-lg">
									{label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</CardAction>
			</CardHeader>
			<CardContent className="relative px-2 pt-4 sm:px-6 sm:pt-6">
				{empty && <p className="absolute inset-0 z-10 flex items-center justify-center px-6 text-center text-sm text-muted-foreground">{t("noData")}</p>}
				<ChartContainer config={config} className="aspect-auto h-[250px] w-full">
					<AreaChart data={filtered}>
						<defs>
							<linearGradient id="fillRequests" x1="0" y1="0" x2="0" y2="1">
								<stop offset="5%" stopColor="var(--color-requests)" stopOpacity={0.8} />
								<stop offset="95%" stopColor="var(--color-requests)" stopOpacity={0.05} />
							</linearGradient>
						</defs>
						<CartesianGrid vertical={false} />
						<XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} tickFormatter={fmt} />
						<ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={(v) => fmt(String(v))} indicator="dot" />} />
						<Area dataKey="requests" type="monotone" fill="url(#fillRequests)" stroke="var(--color-requests)" />
					</AreaChart>
				</ChartContainer>
			</CardContent>
		</Card>
	);
}
