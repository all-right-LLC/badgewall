"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { authClient } from "@/lib/client/auth-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export function AccountForm({ name: initialName, email }: { name: string; email: string }) {
	const t = useTranslations("App.account");
	const tw = useTranslations("App.wall");
	const router = useRouter();
	const [name, setName] = useState(initialName);
	const [busy, setBusy] = useState(false);

	async function save(e: React.FormEvent) {
		e.preventDefault();
		setBusy(true);
		const res = await authClient.updateUser({ name: name.trim().slice(0, 60) });
		setBusy(false);
		if (res.error) toast.error(tw("error"));
		else {
			toast.success(tw("saved"));
			router.refresh();
		}
	}

	async function remove() {
		const res = await authClient.deleteUser();
		if (res.error) return toast.error(t("deleteFailed"));
		router.replace("/app/sign-in");
		router.refresh();
	}

	return (
		<>
			<Card>
				<form onSubmit={save}>
					<CardHeader>
						<CardTitle>{t("profile")}</CardTitle>
					</CardHeader>
					<CardContent className="py-4">
						<FieldGroup>
							<Field>
								<FieldLabel htmlFor="acc-name">{t("name")}</FieldLabel>
								<Input id="acc-name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
							</Field>
							<Field>
								<FieldLabel htmlFor="acc-email">{t("email")}</FieldLabel>
								<Input id="acc-email" value={email} disabled />
							</Field>
						</FieldGroup>
					</CardContent>
					<CardFooter className="justify-end">
						<Button type="submit" disabled={busy || !name.trim()}>
							{busy && <Spinner />}
							{t("save")}
						</Button>
					</CardFooter>
				</form>
			</Card>
			<Card className="border-destructive/40">
				<CardHeader>
					<CardTitle>{t("deleteTitle")}</CardTitle>
					<CardDescription>{t("deleteBody")}</CardDescription>
				</CardHeader>
				<CardFooter className="justify-end">
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button variant="destructive">{t("deleteButton")}</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>{t("deleteConfirm")}</AlertDialogTitle>
								<AlertDialogDescription>{t("deleteConfirmBody")}</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>{tw("cancel")}</AlertDialogCancel>
								<AlertDialogAction variant="destructive" onClick={remove}>
									{t("deleteButton")}
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				</CardFooter>
			</Card>
		</>
	);
}
