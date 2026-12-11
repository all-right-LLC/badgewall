"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { api, ApiError } from "@/lib/client/api";

export function NewWallDialog({ children }: { children: React.ReactNode }) {
	const t = useTranslations("App.newWall");
	const tw = useTranslations("App.wall");
	const router = useRouter();
	const [open, setOpen] = useState(false);
	const [name, setName] = useState("");
	const [site, setSite] = useState("");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function submit(e: React.FormEvent) {
		e.preventDefault();
		setBusy(true);
		setError(null);
		try {
			const { id } = await api<{ id: string }>("/api/walls", { body: { name, siteUrl: site.trim() || null } });
			setOpen(false);
			setName("");
			setSite("");
			router.push(`/app/walls/${id}`);
			router.refresh();
		} catch (err) {
			if (err instanceof ApiError && err.code === "WALL_LIMIT") setError(t("limit", { max: (err.details as { max: number })?.max ?? 20 }));
			else if (err instanceof ApiError && err.code === "INVALID_INPUT") setError(t("invalidSite"));
			else setError(tw("error"));
		} finally {
			setBusy(false);
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{children}</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<form onSubmit={submit}>
					<DialogHeader>
						<DialogTitle>{t("title")}</DialogTitle>
						<DialogDescription>{t("body")}</DialogDescription>
					</DialogHeader>
					<FieldGroup className="py-4">
						<Field>
							<FieldLabel htmlFor="wall-name">{t("name")}</FieldLabel>
							<Input id="wall-name" required maxLength={80} placeholder={t("namePlaceholder")} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
						</Field>
						<Field>
							<FieldLabel htmlFor="wall-site">{t("site")}</FieldLabel>
							<Input id="wall-site" type="url" placeholder={t("sitePlaceholder")} value={site} onChange={(e) => setSite(e.target.value)} />
						</Field>
						{error && <p className="text-sm text-destructive">{error}</p>}
					</FieldGroup>
					<DialogFooter>
						<Button type="submit" disabled={busy || !name.trim()}>
							{busy && <Spinner />}
							{t("create")}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
