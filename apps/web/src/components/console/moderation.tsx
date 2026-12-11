"use client";

import { useEffect, useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { toast } from "sonner";
import { CheckIcon, EyeIcon, EyeOffIcon, SearchIcon, ShieldBanIcon, ShieldCheckIcon } from "lucide-react";
import type { AdminUser, AdminWall, ReportRow } from "@/server/admin";
import { api, ApiError } from "@/lib/client/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

/** 檢舉清單：看完可以結案，或直接隱藏那面牆（會一併結案） */
export function ReportsPanel({ initial }: { initial: ReportRow[] }) {
	const t = useTranslations("App.moderation");
	const format = useFormatter();
	const now = useNow({ updateInterval: 60_000 });
	const [reports, setReports] = useState(initial);
	const [busy, setBusy] = useState<string | null>(null);

	async function resolve(r: ReportRow) {
		setBusy(r.id);
		try {
			await api("/api/admin/reports", { body: { ids: [r.id] } });
			setReports(reports.filter((x) => x.id !== r.id));
			toast.success(t("resolved"));
		} catch {
			toast.error(t("failed"));
		} finally {
			setBusy(null);
		}
	}

	async function hide(r: ReportRow) {
		setBusy(r.id);
		try {
			await api(`/api/admin/walls/${r.wallId}`, { method: "PATCH", body: { hidden: true } });
			setReports(reports.filter((x) => x.wallId !== r.wallId));
			toast.success(t("wallHidden"));
		} catch {
			toast.error(t("failed"));
		} finally {
			setBusy(null);
		}
	}

	if (!reports.length)
		return (
			<Empty className="border border-dashed">
				<EmptyHeader>
					<EmptyTitle>{t("noReports")}</EmptyTitle>
					<EmptyDescription>{t("noReportsBody")}</EmptyDescription>
				</EmptyHeader>
			</Empty>
		);

	return (
		<div className="flex flex-col gap-3">
			{reports.map((r) => (
				<Card key={r.id}>
					<CardHeader>
						<CardTitle className="flex flex-wrap items-center gap-2 text-base">
							{r.wallName ?? t("deletedWall")}
							<Badge variant="outline" className="font-mono">
								{r.wallId}
							</Badge>
							{r.wallHidden && <Badge variant="secondary">{t("hidden")}</Badge>}
						</CardTitle>
						<CardDescription>
							{r.ownerEmail && `${t("owner")}: ${r.ownerEmail} · `}
							{format.relativeTime(r.createdAt, now)}
							{r.contact && ` · ${t("reporter")}: ${r.contact}`}
						</CardDescription>
					</CardHeader>
					<CardContent className="flex flex-col gap-3">
						<p className="text-sm whitespace-pre-wrap">{r.reason}</p>
						<div className="flex flex-wrap justify-end gap-2">
							<Button variant="ghost" size="sm" asChild>
								<a href={`/w/${r.wallId}.html`} target="_blank" rel="noopener">
									<EyeIcon />
									{t("viewWall")}
								</a>
							</Button>
							<Button variant="outline" size="sm" disabled={busy === r.id} onClick={() => resolve(r)}>
								<CheckIcon />
								{t("resolve")}
							</Button>
							{!r.wallHidden && r.wallName && (
								<Button variant="destructive" size="sm" disabled={busy === r.id} onClick={() => hide(r)}>
									{busy === r.id ? <Spinner /> : <EyeOffIcon />}
									{t("hideWall")}
								</Button>
							)}
						</div>
					</CardContent>
				</Card>
			))}
		</div>
	);
}

/** 搜尋牆和使用者：隱藏／恢復牆、停權／恢復帳號 */
export function ModerationSearch({ adminEmail }: { adminEmail: string }) {
	const t = useTranslations("App.moderation");
	const [q, setQ] = useState("");
	const [data, setData] = useState<{ walls: AdminWall[]; users: AdminUser[] } | null>(null);
	const [loading, setLoading] = useState(false);

	async function search(query: string) {
		setLoading(true);
		try {
			setData(await api(`/api/admin/search?q=${encodeURIComponent(query)}`));
		} catch {
			toast.error(t("failed"));
		} finally {
			setLoading(false);
		}
	}

	useEffect(() => {
		const timer = setTimeout(() => void search(q), 300);
		return () => clearTimeout(timer);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [q]);

	async function toggleWall(w: AdminWall) {
		try {
			await api(`/api/admin/walls/${w.id}`, { method: "PATCH", body: { hidden: !w.hidden } });
			toast.success(w.hidden ? t("wallRestored") : t("wallHidden"));
			await search(q);
		} catch {
			toast.error(t("failed"));
		}
	}

	async function toggleUser(u: AdminUser) {
		try {
			await api(`/api/admin/users/${u.id}`, { method: "PATCH", body: { banned: !u.banned } });
			toast.success(u.banned ? t("userRestored") : t("userBanned"));
			await search(q);
		} catch (e) {
			toast.error(e instanceof ApiError && e.code === "CANNOT_BAN_ADMIN" ? t("cannotBanAdmin") : t("failed"));
		}
	}

	return (
		<div className="flex flex-col gap-4">
			<div className="relative">
				<SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
				<Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-8" />
				{loading && <Spinner className="absolute top-1/2 right-2.5 -translate-y-1/2" />}
			</div>
			<Card className="gap-3 py-4">
				<CardHeader>
					<CardTitle className="text-base">{t("walls")}</CardTitle>
				</CardHeader>
				<CardContent className="px-0">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="pl-6">{t("wall")}</TableHead>
								<TableHead className="hidden md:table-cell">{t("owner")}</TableHead>
								<TableHead className="text-right">{t("reports")}</TableHead>
								<TableHead className="w-32 pr-6" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{data?.walls.map((w) => (
								<TableRow key={w.id}>
									<TableCell className="pl-6">
										<div className="font-medium">{w.name}</div>
										<div className="font-mono text-xs text-muted-foreground">{w.id}</div>
									</TableCell>
									<TableCell className="hidden text-sm text-muted-foreground md:table-cell">{w.ownerEmail}</TableCell>
									<TableCell className="text-right tabular-nums">{w.openReports || ""}</TableCell>
									<TableCell className="pr-6 text-right">
										<Button variant={w.hidden ? "outline" : "ghost"} size="sm" onClick={() => toggleWall(w)}>
											{w.hidden ? <EyeIcon /> : <EyeOffIcon />}
											{w.hidden ? t("restore") : t("hide")}
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
			<Card className="gap-3 py-4">
				<CardHeader>
					<CardTitle className="text-base">{t("users")}</CardTitle>
				</CardHeader>
				<CardContent className="px-0">
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead className="pl-6">{t("user")}</TableHead>
								<TableHead className="text-right">{t("walls")}</TableHead>
								<TableHead className="w-32 pr-6" />
							</TableRow>
						</TableHeader>
						<TableBody>
							{data?.users.map((u) => (
								<TableRow key={u.id}>
									<TableCell className="pl-6">
										<div className="font-medium">{u.email}</div>
										<div className="text-xs text-muted-foreground">{u.name}</div>
									</TableCell>
									<TableCell className="text-right tabular-nums">{u.wallCount}</TableCell>
									<TableCell className="pr-6 text-right">
										{u.email.toLowerCase() === adminEmail ? (
											<Badge variant="outline">{t("adminBadge")}</Badge>
										) : u.banned ? (
											<Button variant="outline" size="sm" onClick={() => toggleUser(u)}>
												<ShieldCheckIcon />
												{t("unban")}
											</Button>
										) : (
											<AlertDialog>
												<AlertDialogTrigger asChild>
													<Button variant="ghost" size="sm" className="text-destructive">
														<ShieldBanIcon />
														{t("ban")}
													</Button>
												</AlertDialogTrigger>
												<AlertDialogContent>
													<AlertDialogHeader>
														<AlertDialogTitle>{t("banTitle", { email: u.email })}</AlertDialogTitle>
														<AlertDialogDescription>{t("banBody")}</AlertDialogDescription>
													</AlertDialogHeader>
													<AlertDialogFooter>
														<AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
														<AlertDialogAction variant="destructive" onClick={() => toggleUser(u)}>
															{t("ban")}
														</AlertDialogAction>
													</AlertDialogFooter>
												</AlertDialogContent>
											</AlertDialog>
										)}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
