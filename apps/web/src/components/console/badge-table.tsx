"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { closestCenter, DndContext, KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { toast } from "sonner";
import { CircleAlertIcon, CircleCheckIcon, CircleDashedIcon, CopyIcon, EllipsisVerticalIcon, ExternalLinkIcon, GripVerticalIcon, PencilIcon, PlusIcon, RefreshCwIcon, ShieldIcon, Trash2Icon } from "lucide-react";
import type { Badge } from "@/lib/model";
import { badgeImage } from "@/lib/render-wall";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { BadgeDialog } from "./badge-dialog";
import { HtmlPreview } from "./html-preview";

type Props = {
	wallId: string;
	badges: Badge[];
	setBadges: (b: Badge[]) => void;
	appUrl: string;
	maxBadges: number;
};

/** 徽章表格：拖曳排序（dashboard-01 資料表的做法）、顯示開關、健康狀態、編輯和刪除 */
export function BadgeTable({ wallId, badges, setBadges, appUrl, maxBadges }: Props) {
	const t = useTranslations("App.wall");
	const router = useRouter();
	const dndId = useId();
	const [checking, setChecking] = useState(false);
	const [editing, setEditing] = useState<Badge | null>(null);
	const [adding, setAdding] = useState(false);
	const [deleting, setDeleting] = useState<Badge | null>(null);
	const sensors = useSensors(useSensor(MouseSensor, {}), useSensor(TouchSensor, {}), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

	async function onDragEnd(e: DragEndEvent) {
		const { active, over } = e;
		if (!over || active.id === over.id) return;
		const from = badges.findIndex((b) => b.id === active.id);
		const to = badges.findIndex((b) => b.id === over.id);
		const next = arrayMove(badges, from, to).map((b, i) => ({ ...b, position: i }));
		setBadges(next);
		try {
			await api(`/api/walls/${wallId}/order`, { method: "PUT", body: { order: next.map((b) => b.id) } });
		} catch {
			toast.error(t("error"));
			router.refresh();
		}
	}

	async function toggle(b: Badge, visible: boolean) {
		setBadges(badges.map((x) => (x.id === b.id ? { ...x, visible } : x)));
		try {
			await api(`/api/walls/${wallId}/badges/${b.id}`, { method: "PATCH", body: { visible } });
		} catch {
			toast.error(t("error"));
			router.refresh();
		}
	}

	async function remove(b: Badge) {
		setBadges(badges.filter((x) => x.id !== b.id));
		try {
			await api(`/api/walls/${wallId}/badges/${b.id}`, { method: "DELETE" });
			router.refresh();
		} catch {
			toast.error(t("error"));
			router.refresh();
		}
	}

	async function check() {
		setChecking(true);
		try {
			const res = await api<{ badges: Badge[] }>(`/api/walls/${wallId}/check`, { method: "POST" });
			setBadges(res.badges);
			toast.success(t("checked", { count: res.badges.length }));
			router.refresh();
		} catch {
			toast.error(t("error"));
		} finally {
			setChecking(false);
		}
	}

	const toolbar = (
		<div className="flex items-center justify-end gap-2">
			{badges.length > 0 && (
				<Button variant="outline" size="sm" onClick={check} disabled={checking}>
					{checking ? <Spinner /> : <RefreshCwIcon />}
					{checking ? t("checking") : t("checkNow")}
				</Button>
			)}
			<Button size="sm" onClick={() => setAdding(true)} disabled={badges.length >= maxBadges}>
				<PlusIcon />
				{t("addBadge")}
			</Button>
		</div>
	);

	return (
		<div className="flex flex-col gap-3">
			{toolbar}
			{badges.length >= maxBadges && <p className="text-right text-xs text-muted-foreground">{t("limitBadges", { max: maxBadges })}</p>}
			{badges.length === 0 ? (
				<Empty className="border border-dashed">
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<ShieldIcon />
						</EmptyMedia>
						<EmptyTitle>{t("emptyBadges")}</EmptyTitle>
						<EmptyDescription>{t("emptyBadgesBody")}</EmptyDescription>
					</EmptyHeader>
					<EmptyContent>
						<Button onClick={() => setAdding(true)}>
							<PlusIcon />
							{t("addBadge")}
						</Button>
					</EmptyContent>
				</Empty>
			) : (
				<div className="overflow-hidden rounded-lg border">
					<DndContext collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragEnd={onDragEnd} sensors={sensors} id={dndId}>
						<Table>
							<TableHeader className="sticky top-0 z-10 bg-muted">
								<TableRow>
									<TableHead className="w-8" />
									<TableHead>{t("columns.badge")}</TableHead>
									<TableHead className="hidden md:table-cell">{t("columns.type")}</TableHead>
									<TableHead>{t("columns.health")}</TableHead>
									<TableHead className="w-16">{t("columns.visible")}</TableHead>
									<TableHead className="w-10" />
								</TableRow>
							</TableHeader>
							<TableBody>
								<SortableContext items={badges.map((b) => b.id)} strategy={verticalListSortingStrategy}>
									{badges.map((b) => (
										<BadgeRow key={b.id} badge={b} appUrl={appUrl} onToggle={toggle} onEdit={() => setEditing(b)} onDelete={() => setDeleting(b)} />
									))}
								</SortableContext>
							</TableBody>
						</Table>
					</DndContext>
				</div>
			)}

			<BadgeDialog
				open={adding || editing !== null}
				onOpenChange={(o) => {
					if (!o) {
						setAdding(false);
						setEditing(null);
					}
				}}
				wallId={wallId}
				badge={editing}
				maxBadges={maxBadges}
				onSaved={() => router.refresh()}
			/>

			<AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>{t("deleteBadgeTitle")}</AlertDialogTitle>
						<AlertDialogDescription>{t("deleteBadgeBody", { name: deleting?.name ?? "" })}</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={() => deleting && remove(deleting)}>
							{t("delete")}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}

function HealthBadge({ badge }: { badge: Badge }) {
	const t = useTranslations("App.wall.health");
	const format = useFormatter();
	const now = useNow({ updateInterval: 60_000 });
	const icon =
		badge.health === "ok" ? (
			<CircleCheckIcon className="fill-emerald-500 text-white dark:fill-emerald-400 dark:text-background" />
		) : badge.health === "broken" ? (
			<CircleAlertIcon />
		) : (
			<CircleDashedIcon />
		);
	const content = (
		<UiBadge variant="outline" className={`px-1.5 ${badge.health === "broken" ? "text-destructive" : "text-muted-foreground"}`}>
			{icon}
			{t(badge.health)}
		</UiBadge>
	);
	if (!badge.checkedAt && !badge.healthDetail) return content;
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<span>{content}</span>
			</TooltipTrigger>
			<TooltipContent>
				{badge.healthDetail && <div>{badge.healthDetail}</div>}
				{badge.checkedAt && <div className="opacity-70">{format.relativeTime(badge.checkedAt, now)}</div>}
			</TooltipContent>
		</Tooltip>
	);
}

function BadgeRow({ badge, appUrl, onToggle, onEdit, onDelete }: { badge: Badge; appUrl: string; onToggle: (b: Badge, v: boolean) => void; onEdit: () => void; onDelete: () => void }) {
	const t = useTranslations("App.wall");
	const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: badge.id });
	const img = badgeImage(badge, appUrl).light;
	return (
		<TableRow ref={setNodeRef} data-dragging={isDragging} className="relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:opacity-80" style={{ transform: CSS.Transform.toString(transform), transition }}>
			<TableCell className="pr-0">
				<Button ref={setActivatorNodeRef} {...attributes} {...listeners} variant="ghost" size="icon" className="size-7 cursor-grab text-muted-foreground hover:bg-transparent active:cursor-grabbing">
					<GripVerticalIcon className="size-3.5" />
					<span className="sr-only">{t("dragHandle")}</span>
				</Button>
			</TableCell>
			<TableCell className="max-w-0 min-w-48">
				<button type="button" onClick={onEdit} className="flex w-full min-w-0 items-center gap-3 text-left">
					{badge.kind === "html" ? (
						<HtmlPreview html={badge.html ?? ""} className={`max-h-10 max-w-40 text-xs ${badge.visible ? "" : "opacity-40"}`} />
					) : (
						// eslint-disable-next-line @next/next/no-img-element
						<img src={img} alt="" className={`h-8 w-auto max-w-32 shrink-0 object-contain ${badge.visible ? "" : "opacity-40"}`} loading="lazy" />
					)}
					<span className="min-w-0">
						<span className="block truncate font-medium">{badge.name}</span>
						{badge.href && <span className="block truncate text-xs text-muted-foreground">{badge.href.replace(/^https:\/\//, "")}</span>}
					</span>
				</button>
			</TableCell>
			<TableCell className="hidden md:table-cell">
				<UiBadge variant="outline" className="px-1.5 text-muted-foreground">
					{t(`types.${badge.kind}`)}
				</UiBadge>
				{badge.rel && <span className="ml-1 text-xs text-muted-foreground">{badge.rel}</span>}
			</TableCell>
			<TableCell>
				<HealthBadge badge={badge} />
			</TableCell>
			<TableCell>
				<Switch checked={badge.visible} onCheckedChange={(v) => onToggle(badge, v)} aria-label={t("columns.visible")} />
			</TableCell>
			<TableCell>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="ghost" className="flex size-8 text-muted-foreground data-[state=open]:bg-muted" size="icon">
							<EllipsisVerticalIcon />
							<span className="sr-only">{t("moreActions")}</span>
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end" className="w-44">
						<DropdownMenuItem onClick={onEdit}>
							<PencilIcon />
							{t("edit")}
						</DropdownMenuItem>
						{badge.href && (
							<DropdownMenuItem asChild>
								<a href={badge.href} target="_blank" rel="noopener">
									<ExternalLinkIcon />
									{t("openLink")}
								</a>
							</DropdownMenuItem>
						)}
						{badge.kind !== "html" && (
							<DropdownMenuItem
								onClick={() => {
									navigator.clipboard.writeText(img);
									toast.success(t("copied"));
								}}
							>
								<CopyIcon />
								{t("copyImage")}
							</DropdownMenuItem>
						)}
						<DropdownMenuSeparator />
						<DropdownMenuItem variant="destructive" onClick={onDelete}>
							<Trash2Icon />
							{t("delete")}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</TableCell>
		</TableRow>
	);
}
