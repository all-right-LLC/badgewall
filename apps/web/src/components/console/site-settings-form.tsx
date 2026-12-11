"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { SiteSettings } from "@/lib/model";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function SiteSettingsForm({ initial, emailConfigured }: { initial: SiteSettings; emailConfigured: boolean }) {
	const t = useTranslations("App.admin");
	const tw = useTranslations("App.wall");
	const router = useRouter();
	const [s, setS] = useState(initial);
	const [emails, setEmails] = useState(initial.allowedEmails.join("\n"));
	const [busy, setBusy] = useState(false);
	const list = emails
		.split(/[\s,]+/)
		.map((e) => e.trim().toLowerCase())
		.filter(Boolean);
	const badEmails = list.filter((e) => !EMAIL_RE.test(e));
	const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => setS({ ...s, [key]: value });
	const int = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Number.parseInt(v, 10) || min));

	async function save(e: React.FormEvent) {
		e.preventDefault();
		setBusy(true);
		try {
			const res = await api<{ settings: SiteSettings }>("/api/admin/settings", { method: "PUT", body: { ...s, allowedEmails: [...new Set(list)] } });
			setS(res.settings);
			setEmails(res.settings.allowedEmails.join("\n"));
			toast.success(tw("saved"));
			router.refresh();
		} catch {
			toast.error(tw("error"));
		} finally {
			setBusy(false);
		}
	}

	const toggle = (key: "poweredByDefault" | "poweredByLocked" | "stats" | "healthEmail", label: string, hint: string, disabled = false) => (
		<Field orientation="horizontal" className="justify-between">
			<div className="flex flex-col gap-1">
				<FieldLabel htmlFor={key}>{label}</FieldLabel>
				<FieldDescription>{hint}</FieldDescription>
			</div>
			<Switch id={key} checked={s[key]} disabled={disabled} onCheckedChange={(v) => set(key, v)} />
		</Field>
	);

	return (
		<Card>
			<form onSubmit={save}>
				<CardHeader>
					<CardTitle>{t("settingsTitle")}</CardTitle>
					<CardDescription>{t("settingsBody")}</CardDescription>
				</CardHeader>
				<CardContent className="py-4">
					<FieldGroup>
						<Field>
							<FieldLabel>{t("registration")}</FieldLabel>
							<ToggleGroup type="single" variant="outline" value={s.registration} onValueChange={(v) => v && set("registration", v as SiteSettings["registration"])} className="w-full *:flex-1">
								<ToggleGroupItem value="closed">{t("closed")}</ToggleGroupItem>
								<ToggleGroupItem value="open">{t("open")}</ToggleGroupItem>
							</ToggleGroup>
							<FieldDescription>{s.registration === "open" ? t("openHint") : t("closedHint")}</FieldDescription>
							{s.registration === "open" && !emailConfigured && <p className="text-sm text-destructive">{t("openNoEmail")}</p>}
						</Field>
						{s.registration === "closed" && (
							<Field>
								<FieldLabel htmlFor="allowed">{t("allowedEmails")}</FieldLabel>
								<Textarea id="allowed" rows={4} className="font-mono text-xs" placeholder="friend@example.com" value={emails} onChange={(e) => setEmails(e.target.value)} />
								<FieldDescription>{t("allowedEmailsHint")}</FieldDescription>
								{badEmails.length > 0 && <p className="text-sm text-destructive">{t("badEmails", { list: badEmails.join(", ") })}</p>}
							</Field>
						)}
						<FieldSeparator />
						<div className="grid gap-4 sm:grid-cols-2">
							<Field>
								<FieldLabel htmlFor="maxWalls">{t("maxWalls")}</FieldLabel>
								<Input id="maxWalls" type="number" min={1} max={1000} value={s.maxWalls} onChange={(e) => set("maxWalls", int(e.target.value, 1, 1000))} />
							</Field>
							<Field>
								<FieldLabel htmlFor="maxBadges">{t("maxBadges")}</FieldLabel>
								<Input id="maxBadges" type="number" min={1} max={500} value={s.maxBadges} onChange={(e) => set("maxBadges", int(e.target.value, 1, 500))} />
							</Field>
						</div>
						<FieldDescription>{t("limitsHint")}</FieldDescription>
						<FieldSeparator />
						{toggle("poweredByDefault", t("poweredByDefault"), t("poweredByDefaultHint"), s.poweredByLocked)}
						{toggle("poweredByLocked", t("poweredByLocked"), t("poweredByLockedHint"))}
						<FieldSeparator />
						{toggle("stats", t("stats"), t("statsHint"))}
						{toggle("healthEmail", t("healthEmail"), emailConfigured ? t("healthEmailHint") : t("healthEmailNoEmail"))}
						<Field>
							<FieldLabel htmlFor="healthBatch">{t("healthBatch")}</FieldLabel>
							<Input id="healthBatch" type="number" min={1} max={200} className="sm:w-40" value={s.healthBatch} onChange={(e) => set("healthBatch", int(e.target.value, 1, 200))} />
							<FieldDescription>{t("healthBatchHint")}</FieldDescription>
						</Field>
					</FieldGroup>
				</CardContent>
				<CardFooter className="justify-end">
					<Button type="submit" disabled={busy || badEmails.length > 0}>
						{busy && <Spinner />}
						{t("save")}
					</Button>
				</CardFooter>
			</form>
		</Card>
	);
}
