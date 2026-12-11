"use client";

import Link from "next/link";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { ChevronRightIcon, CircleAlertIcon, CircleCheckIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Row = { id: string; name: string; siteUrl: string | null; badgeCount: number; brokenCount: number; requests30d: number; updatedAt: number };

/** 總覽頁的牆列表（dashboard-01 資料表的外觀） */
export function WallsTable({ walls }: { walls: Row[] }) {
	const t = useTranslations("App.table");
	const format = useFormatter();
	const now = useNow({ updateInterval: 60_000 });
	return (
		<div className="overflow-hidden rounded-lg border">
			<Table>
				<TableHeader className="sticky top-0 z-10 bg-muted">
					<TableRow>
						<TableHead className="pl-4">{t("name")}</TableHead>
						<TableHead className="hidden md:table-cell">{t("id")}</TableHead>
						<TableHead className="text-right">{t("badges")}</TableHead>
						<TableHead>{t("health")}</TableHead>
						<TableHead className="hidden text-right sm:table-cell">{t("requests")}</TableHead>
						<TableHead className="hidden lg:table-cell">{t("updated")}</TableHead>
						<TableHead className="w-10" />
					</TableRow>
				</TableHeader>
				<TableBody>
					{walls.map((w) => (
						<TableRow key={w.id} className="relative">
							<TableCell className="pl-4">
								<Link href={`/app/walls/${w.id}`} className="font-medium after:absolute after:inset-0">
									{w.name}
								</Link>
								{w.siteUrl && <div className="truncate text-xs text-muted-foreground">{w.siteUrl.replace(/^https:\/\//, "")}</div>}
							</TableCell>
							<TableCell className="hidden font-mono text-xs text-muted-foreground md:table-cell">{w.id}</TableCell>
							<TableCell className="text-right tabular-nums">{w.badgeCount}</TableCell>
							<TableCell>
								{w.brokenCount ? (
									<Badge variant="outline" className="px-1.5 text-destructive">
										<CircleAlertIcon />
										{t("broken", { count: w.brokenCount })}
									</Badge>
								) : (
									<Badge variant="outline" className="px-1.5 text-muted-foreground">
										<CircleCheckIcon className="fill-emerald-500 text-white dark:fill-emerald-400 dark:text-background" />
										{t("allGood")}
									</Badge>
								)}
							</TableCell>
							<TableCell className="hidden text-right tabular-nums sm:table-cell">{w.requests30d.toLocaleString()}</TableCell>
							<TableCell className="hidden text-muted-foreground lg:table-cell">{format.relativeTime(w.updatedAt, now)}</TableCell>
							<TableCell>
								<ChevronRightIcon className="size-4 text-muted-foreground" />
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
