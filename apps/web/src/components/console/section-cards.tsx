import { getTranslations } from "next-intl/server";
import { CircleAlertIcon, CircleCheckIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

type Stats = { walls: number; maxWalls: number; badges: number; activeWalls: number; broken: number; requests: number; previous: number };

/** dashboard-01 的統計卡 */
export async function SectionCards({ stats }: { stats: Stats }) {
	const t = await getTranslations("App.overview");
	const change = stats.previous > 0 ? ((stats.requests - stats.previous) / stats.previous) * 100 : null;
	return (
		<div className="grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:bg-card">
			<Card className="@container/card">
				<CardHeader>
					<CardDescription>{t("walls")}</CardDescription>
					<CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{stats.walls}</CardTitle>
				</CardHeader>
				<CardFooter className="text-sm text-muted-foreground">{t("wallsFooter", { count: stats.walls, max: stats.maxWalls })}</CardFooter>
			</Card>
			<Card className="@container/card">
				<CardHeader>
					<CardDescription>{t("badges")}</CardDescription>
					<CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{stats.badges}</CardTitle>
				</CardHeader>
				<CardFooter className="text-sm text-muted-foreground">{t("badgesFooter", { count: stats.activeWalls })}</CardFooter>
			</Card>
			<Card className="@container/card">
				<CardHeader>
					<CardDescription>{t("attention")}</CardDescription>
					<CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{stats.broken}</CardTitle>
					<CardAction>
						<Badge variant="outline" className={stats.broken ? "text-destructive" : "text-emerald-600 dark:text-emerald-400"}>
							{stats.broken ? <CircleAlertIcon /> : <CircleCheckIcon />}
						</Badge>
					</CardAction>
				</CardHeader>
				<CardFooter className="text-sm text-muted-foreground">{stats.broken ? t("attentionBad") : t("attentionOk")}</CardFooter>
			</Card>
			<Card className="@container/card">
				<CardHeader>
					<CardDescription>{t("requests")}</CardDescription>
					<CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">{stats.requests.toLocaleString()}</CardTitle>
					{change !== null && (
						<CardAction>
							<Badge variant="outline">
								{change >= 0 ? <TrendingUpIcon /> : <TrendingDownIcon />}
								{change >= 0 ? "+" : ""}
								{change.toFixed(1)}%
							</Badge>
						</CardAction>
					)}
				</CardHeader>
				<CardFooter className="flex-col items-start gap-1.5 text-sm">
					<div className="text-muted-foreground">{t("requestsFooter")}</div>
					{change !== null && <div className="text-xs text-muted-foreground">{t("vsPrevious")}</div>}
				</CardFooter>
			</Card>
		</div>
	);
}
