"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ALIGNS, LAYOUTS, THEMES, type Wall, type WallSettings } from "@/lib/model";
import { api } from "@/lib/client/api";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

/** 外觀設定：改了就更新預覽，停手 600ms 後自動儲存 */
export function AppearanceForm({ wall, setWall, poweredByForced }: { wall: Wall; setWall: (w: Wall) => void; poweredByForced: boolean }) {
	const t = useTranslations("App.appearance");
	const tw = useTranslations("App.wall");
	const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const pending = useRef<Partial<WallSettings>>({});
	const s = wall.settings;

	useEffect(() => () => {
		if (timer.current) clearTimeout(timer.current);
	}, []);

	function update(patch: Partial<WallSettings>) {
		setWall({ ...wall, settings: { ...s, ...patch } });
		pending.current = { ...pending.current, ...patch };
		if (timer.current) clearTimeout(timer.current);
		timer.current = setTimeout(async () => {
			const settings = pending.current;
			pending.current = {};
			try {
				// 只送有改的欄位；不 refresh，畫面上已經是最新的，refresh 反而會用較舊的伺服器資料蓋掉正在調的值
				await api(`/api/walls/${wall.id}`, { method: "PATCH", body: { settings } });
				toast.success(tw("saved"), { id: "appearance" });
			} catch {
				toast.error(tw("error"));
			}
		}, 600);
	}

	return (
		<Card>
			<CardContent>
				<FieldGroup className="gap-6">
					<Field>
						<FieldLabel>{t("layout")}</FieldLabel>
						<ToggleGroup type="single" variant="outline" value={s.layout} onValueChange={(v) => v && update({ layout: v as WallSettings["layout"] })} className="w-full *:flex-1">
							{LAYOUTS.map((l) => (
								<ToggleGroupItem key={l} value={l}>
									{t(`layouts.${l}`)}
								</ToggleGroupItem>
							))}
						</ToggleGroup>
					</Field>
					{/* 跑馬燈整排在捲動，對齊方式沒有作用，不顯示 */}
					{s.layout !== "marquee" && (
						<Field>
							<FieldLabel>{t("align")}</FieldLabel>
							<ToggleGroup type="single" variant="outline" value={s.align} onValueChange={(v) => v && update({ align: v as WallSettings["align"] })} className="w-full *:flex-1">
								{ALIGNS.map((a) => (
									<ToggleGroupItem key={a} value={a}>
										{t(`aligns.${a}`)}
									</ToggleGroupItem>
								))}
							</ToggleGroup>
						</Field>
					)}
					<Field>
						<div className="flex items-center justify-between">
							<FieldLabel>{t("height")}</FieldLabel>
							<span className="text-sm text-muted-foreground tabular-nums">{s.height ? `${s.height}px` : t("heightOriginal")}</span>
						</div>
						<Slider min={0} max={120} step={2} value={[s.height]} onValueChange={([v]) => update({ height: v < 16 ? 0 : v })} />
					</Field>
					<Field>
						<div className="flex items-center justify-between">
							<FieldLabel>{t("gap")}</FieldLabel>
							<span className="text-sm text-muted-foreground tabular-nums">{s.gap}px</span>
						</div>
						<Slider min={0} max={48} step={2} value={[s.gap]} onValueChange={([v]) => update({ gap: v })} />
					</Field>
					{s.layout === "marquee" && (
						<Field>
							<div className="flex items-center justify-between">
								<FieldLabel>{t("speed")}</FieldLabel>
								<span className="text-sm text-muted-foreground tabular-nums">{t("speedValue", { seconds: s.speed })}</span>
							</div>
							<Slider min={10} max={120} step={5} value={[s.speed]} onValueChange={([v]) => update({ speed: v })} />
						</Field>
					)}
					<Field>
						<FieldLabel>{t("theme")}</FieldLabel>
						<Select value={s.theme} onValueChange={(v) => update({ theme: v as WallSettings["theme"] })}>
							<SelectTrigger className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{THEMES.map((th) => (
									<SelectItem key={th} value={th}>
										{t(`themes.${th}`)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<FieldDescription>{t("themeHint")}</FieldDescription>
					</Field>
					<Field orientation="horizontal" className="justify-between">
						<div className="flex flex-col gap-1">
							<FieldLabel htmlFor="powered">{t("poweredBy")}</FieldLabel>
							<FieldDescription>{poweredByForced ? t("poweredByForced") : t("poweredByHint")}</FieldDescription>
						</div>
						<Switch id="powered" checked={poweredByForced || s.poweredBy} disabled={poweredByForced} onCheckedChange={(v) => update({ poweredBy: v })} />
					</Field>
				</FieldGroup>
			</CardContent>
		</Card>
	);
}
