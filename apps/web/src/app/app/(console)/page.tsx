import { getTranslations } from "next-intl/server";
import { PlusIcon, LayoutGridIcon } from "lucide-react";
import { requireSession } from "@/server/auth";
import { getEnv } from "@/server/env";
import { getSiteSettings } from "@/server/site-settings";
import { dailyRequests, listWalls } from "@/server/walls";
import { SiteHeader } from "@/components/console/site-header";
import { SectionCards } from "@/components/console/section-cards";
import { RequestsChart } from "@/components/console/requests-chart";
import { WallsTable } from "@/components/console/walls-table";
import { NewWallDialog } from "@/components/console/new-wall-dialog";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

export async function generateMetadata() {
	const t = await getTranslations("App.overview");
	return { title: t("title") };
}

export default async function OverviewPage() {
	const session = await requireSession();
	const env = getEnv();
	const site = await getSiteSettings(env);
	const t = await getTranslations("App.overview");
	const tn = await getTranslations("App.nav");
	const [walls, series] = await Promise.all([listWalls(env.DB, session.user.id), dailyRequests(env.DB, session.user.id, 90)]);
	const prev = await env.DB.prepare(
		"SELECT COALESCE(SUM(d.requests), 0) AS n FROM wall_daily d JOIN wall w ON w.id = d.wall_id WHERE w.user_id = ? AND d.day >= ? AND d.day < ?",
	)
		.bind(session.user.id, series.at(-60)!.day, series.at(-30)!.day)
		.first<{ n: number }>();
	const stats = {
		walls: walls.length,
		maxWalls: site.maxWalls,
		badges: walls.reduce((s, w) => s + w.badgeCount, 0),
		activeWalls: walls.filter((w) => w.badgeCount > 0).length,
		broken: walls.reduce((s, w) => s + w.brokenCount, 0),
		requests: series.slice(-30).reduce((s, d) => s + d.requests, 0),
		previous: prev?.n ?? 0,
	};

	return (
		<>
			<SiteHeader title={t("title")}>
				<NewWallDialog>
					<Button size="sm">
						<PlusIcon />
						<span className="hidden sm:inline">{tn("newWall")}</span>
					</Button>
				</NewWallDialog>
			</SiteHeader>
			<div className="flex flex-1 flex-col">
				<div className="@container/main flex flex-1 flex-col gap-2">
					{walls.length === 0 ? (
						<Empty className="m-4 border border-dashed lg:m-6">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<LayoutGridIcon />
								</EmptyMedia>
								<EmptyTitle>{t("empty")}</EmptyTitle>
								<EmptyDescription>{t("emptyBody")}</EmptyDescription>
							</EmptyHeader>
							<EmptyContent>
								<NewWallDialog>
									<Button>
										<PlusIcon />
										{tn("newWall")}
									</Button>
								</NewWallDialog>
							</EmptyContent>
						</Empty>
					) : (
						<div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
							<SectionCards stats={stats} />
							<div className="px-4 lg:px-6">
								<RequestsChart data={series} />
							</div>
							<div className="flex flex-col gap-3 px-4 lg:px-6">
								<h2 className="text-base font-medium">{t("tableTitle")}</h2>
								<WallsTable walls={walls} />
							</div>
						</div>
					)}
				</div>
			</div>
		</>
	);
}
