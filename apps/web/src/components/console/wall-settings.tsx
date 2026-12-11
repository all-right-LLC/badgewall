"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { Wall } from "@/lib/model";
import { isSafeUrl } from "@/lib/model";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { CodeBlock } from "./code-block";

export function WallSettingsForm({ wall, badgeCount, appUrl }: { wall: Wall; badgeCount: number; appUrl: string }) {
	const t = useTranslations("App.settings");
	const tn = useTranslations("App.newWall");
	const tw = useTranslations("App.wall");
	const router = useRouter();
	const [name, setName] = useState(wall.name);
	const [site, setSite] = useState(wall.siteUrl ?? "");
	const [busy, setBusy] = useState(false);
	const siteOk = !site.trim() || isSafeUrl(site.trim());

	async function save(e: React.FormEvent) {
		e.preventDefault();
		setBusy(true);
		try {
			await api(`/api/walls/${wall.id}`, { method: "PATCH", body: { name, siteUrl: site.trim() || null } });
			toast.success(tw("saved"));
			router.refresh();
		} catch {
			toast.error(tw("error"));
		} finally {
			setBusy(false);
		}
	}

	async function remove() {
		await api(`/api/walls/${wall.id}`, { method: "DELETE" });
		router.replace("/app");
		router.refresh();
	}

	return (
		<div className="flex flex-col gap-4">
			<Card>
				<form onSubmit={save}>
					<CardHeader>
						<CardTitle>{t("general")}</CardTitle>
					</CardHeader>
					<CardContent className="py-4">
						<FieldGroup>
							<Field>
								<FieldLabel htmlFor="ws-name">{tn("name")}</FieldLabel>
								<Input id="ws-name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
							</Field>
							<Field>
								<FieldLabel htmlFor="ws-site">{tn("site")}</FieldLabel>
								<Input id="ws-site" type="url" value={site} onChange={(e) => setSite(e.target.value)} placeholder={tn("sitePlaceholder")} aria-invalid={!siteOk} />
								{!siteOk && <p className="text-sm text-destructive">{tn("invalidSite")}</p>}
							</Field>
						</FieldGroup>
					</CardContent>
					<CardFooter className="justify-end">
						<Button type="submit" disabled={busy || !name.trim() || !siteOk}>
							{busy && <Spinner />}
							{t("save")}
						</Button>
					</CardFooter>
				</form>
			</Card>
			<Card>
				<CardHeader>
					<CardTitle>{t("report")}</CardTitle>
					<CardDescription>{t("reportBody")}</CardDescription>
				</CardHeader>
				<CardContent>
					<CodeBlock code={`${appUrl}/report?wall=${wall.id}`} label="Copy" />
				</CardContent>
			</Card>
			<Card className="border-destructive/40">
				<CardHeader>
					<CardTitle>{t("danger")}</CardTitle>
					<CardDescription>{t("dangerBody")}</CardDescription>
				</CardHeader>
				<CardFooter className="justify-end">
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button variant="destructive">{t("deleteWall")}</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>{t("deleteWallTitle", { name: wall.name })}</AlertDialogTitle>
								<AlertDialogDescription>{t("deleteWallBody", { count: badgeCount })}</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>{tw("cancel")}</AlertDialogCancel>
								<AlertDialogAction variant="destructive" onClick={remove}>
									{t("deleteWall")}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</CardFooter>
			</Card>
		</div>
	);
}
