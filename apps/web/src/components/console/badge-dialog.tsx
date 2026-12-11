"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { isSafeUrl, SHIELD_PARAMS, SHIELD_SOURCES, SHIELD_STYLES, shieldSchema, type Badge, type BadgeInput, type ShieldConfig, type ShieldSource, type Adapt } from "@/lib/model";
import { parseEmbed, type ParsedBadge } from "@/lib/parse-embed";
import { sanitizeHtml } from "@/lib/sanitize-html";
import { HtmlPreview } from "./html-preview";
import { measureHtmlHeight } from "@/lib/client/measure-html";
import { detectAdapt } from "@/lib/client/detect-adapt";
import { publicShieldPath } from "@/lib/shield-url";
import { api, ApiError } from "@/lib/client/api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Spinner } from "@/components/ui/spinner";

type Props = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	wallId: string;
	/** 有值時是編輯模式 */
	badge: Badge | null;
	maxBadges: number;
	onSaved: () => void;
};

/** adapt：auto 表示存檔時自動判斷 */
type Manual = { name: string; href: string; imgLight: string; imgDark: string; width: string; height: string; rel: string; adapt: "auto" | Adapt };
const emptyManual: Manual = { name: "", href: "", imgLight: "", imgDark: "", width: "", height: "", rel: "", adapt: "auto" };
const emptyShield: ShieldConfig = { source: "static", params: {}, label: "", message: "", color: "blue", style: "flat" };

function num(v: string) {
	const n = Number.parseInt(v, 10);
	return Number.isFinite(n) && n > 0 ? n : null;
}

/** 新增／編輯徽章：貼目錄站給的程式碼、shields 徽章、手動填寫 */
export function BadgeDialog(props: Props) {
	const { open, onOpenChange, badge } = props;
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
				{/* 每次打開都重新掛載表單，狀態從 badge 初始化 */}
				{open && <BadgeForm key={badge?.id ?? "new"} {...props} />}
			</DialogContent>
		</Dialog>
	);
}

function initialManual(badge: Badge | null): Manual {
	if (badge?.kind !== "image") return emptyManual;
	return {
		name: badge.name,
		href: badge.href ?? "",
		imgLight: badge.imgLight ?? "",
		imgDark: badge.imgDark ?? "",
		width: badge.width ? String(badge.width) : "",
		height: badge.height ? String(badge.height) : "",
		rel: badge.rel ?? "",
		adapt: badge.adapt,
	};
}

function BadgeForm({ onOpenChange, wallId, badge, maxBadges, onSaved }: Props) {
	const t = useTranslations("App.add");
	const tw = useTranslations("App.wall");
	const editing = badge !== null;
	const isShield = badge?.kind === "shield" && badge.shield;
	const [tab, setTab] = useState(badge ? (badge.kind === "image" ? "manual" : badge.kind) : "paste");
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [paste, setPaste] = useState("");
	const [parsed, setParsed] = useState<ParsedBadge[]>([]);
	const [manual, setManual] = useState<Manual>(() => initialManual(badge));
	const [shield, setShield] = useState<ShieldConfig>(isShield ? badge.shield! : emptyShield);
	const [shieldName, setShieldName] = useState(isShield ? badge.name : "");
	const [shieldHref, setShieldHref] = useState(isShield ? (badge.href ?? "") : "");
	const [htmlName, setHtmlName] = useState(badge?.kind === "html" ? badge.name : "");
	const [htmlCode, setHtmlCode] = useState(badge?.kind === "html" ? (badge.html ?? "") : "");


	async function save(inputs: BadgeInput[]) {
		setBusy(true);
		setError(null);
		try {
			if (editing) await api(`/api/walls/${wallId}/badges/${badge.id}`, { method: "PUT", body: inputs[0] });
			else await api(`/api/walls/${wallId}/badges`, { body: inputs });
			toast.success(tw("saved"));
			onOpenChange(false);
			onSaved();
		} catch (e) {
			if (e instanceof ApiError && e.code === "BADGE_LIMIT") setError(tw("limitBadges", { max: maxBadges }));
			else if (e instanceof ApiError && e.code === "UNSAFE_URL") setError(tw("unsafe"));
			else if (e instanceof ApiError && e.code === "INVALID_INPUT") setError(t("invalidUrl"));
			else if (e instanceof ApiError && e.code === "INVALID_HTML") setError(t("invalidHtml"));
			else setError(tw("error"));
		} finally {
			setBusy(false);
		}
	}

	// 貼上的徽章：連結和圖片都要是 https
	const pasteValid =
		parsed.length > 0 && parsed.every((p) => p.name.trim() && (p.kind === "html" ? Boolean(p.html) : p.href && isSafeUrl(p.href) && isSafeUrl(p.imgLight) && (!p.imgDark || isSafeUrl(p.imgDark))));
	async function submitPaste() {
		setBusy(true);
		// 沒有深色版的圖片：先判斷要怎麼補（並行，每張最多約 10 秒）
		const inputs = await Promise.all(
			parsed.map(async (p): Promise<BadgeInput> =>
				p.kind === "html"
					? { kind: "html", name: p.name.trim(), html: p.html!, height: measureHtmlHeight(p.html!) }
					: {
							kind: "image",
							name: p.name.trim(),
							href: p.href!,
							imgLight: p.imgLight,
							imgDark: p.imgDark,
							width: p.width,
							height: p.height,
							rel: (p.rel ?? "") as "",
							adapt: p.imgDark ? "none" : await detectAdapt(p.imgLight),
						},
			),
		);
		void save(inputs);
	}

	const manualValid = manual.name.trim() && isSafeUrl(manual.href) && isSafeUrl(manual.imgLight) && (!manual.imgDark || isSafeUrl(manual.imgDark));
	async function submitManual() {
		setBusy(true);
		const imgLight = manual.imgLight.trim();
		const adapt: Adapt = manual.imgDark.trim() ? "none" : manual.adapt === "auto" ? await detectAdapt(imgLight) : manual.adapt;
		void save([
			{
				kind: "image",
				name: manual.name.trim(),
				href: manual.href.trim(),
				imgLight: manual.imgLight.trim(),
				imgDark: manual.imgDark.trim() || null,
				width: num(manual.width),
				height: num(manual.height),
				rel: manual.rel as "",
				adapt,
				visible: badge?.visible,
			},
		]);
	}

	const cleanShield = (): ShieldConfig => ({
		...shield,
		label: shield.label?.trim() || undefined,
		message: shield.message?.trim() || undefined,
		color: shield.color?.trim() || undefined,
		labelColor: shield.labelColor?.trim() || undefined,
		params: Object.fromEntries(Object.entries(shield.params).filter(([, v]) => v)) as ShieldConfig["params"],
	});
	const shieldParsed = shieldSchema.safeParse(cleanShield());
	const shieldPath = shieldParsed.success ? publicShieldPath(shieldParsed.data) : null;
	const shieldValid = shieldParsed.success && shieldPath && (!shieldHref || isSafeUrl(shieldHref)) && SHIELD_PARAMS[shield.source].filter((p) => p !== "branch" && p !== "period").every((p) => shield.params[p]) && (shield.source !== "static" || shield.message?.trim());
	function submitShield() {
		if (!shieldParsed.success) return;
		const name = shieldName.trim() || shield.label?.trim() || t(`sources.${shield.source}`);
		void save([{ kind: "shield", name, href: shieldHref.trim() || null, shield: shieldParsed.data, visible: badge?.visible }]);
	}

	const updateParsed = (i: number, patch: Partial<ParsedBadge>) => setParsed(parsed.map((p, j) => (i === j ? { ...p, ...patch } : p)));

	const pastePanel = (
		<FieldGroup>
			<Field>
				<FieldLabel htmlFor="paste">{t("pasteLabel")}</FieldLabel>
				<Textarea id="paste" rows={5} className="font-mono text-xs" placeholder={t.raw("pastePlaceholder") as string} value={paste} onChange={(e) => (setPaste(e.target.value), setParsed(parseEmbed(e.target.value)))} autoFocus />
				<FieldDescription>{t("pasteHint")}</FieldDescription>
			</Field>
			{paste.trim() && <p className="text-sm font-medium">{t("found", { count: parsed.length })}</p>}
			{parsed.length > 0 && (
				<ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
					{parsed.map((p, i) => (
						<li key={i} className="flex items-center gap-3 rounded-lg border p-2">
							{p.kind === "html" ? (
								<HtmlPreview html={p.html ?? ""} className="max-h-12 max-w-36 text-xs" />
							) : (
								// eslint-disable-next-line @next/next/no-img-element
								<img src={p.imgLight} alt="" className="h-9 w-auto max-w-28 shrink-0 object-contain" />
							)}
							<div className="grid min-w-0 flex-1 gap-1.5">
								<Input value={p.name} onChange={(e) => updateParsed(i, { name: e.target.value })} className="h-8" aria-label={t("name")} />
								{p.kind === "html" ? (
									<p className="flex items-center gap-1.5 truncate px-1 text-xs text-muted-foreground">
										<span className="rounded bg-muted px-1.5 py-0.5 font-medium">{t("htmlBadge")}</span>
										{p.href?.replace(/^https:\/\//, "") ?? t("noLinkHtml")}
									</p>
								) : (
									<Input
									value={p.href ?? ""}
									placeholder={t("noLink")}
									onChange={(e) => updateParsed(i, { href: e.target.value })}
									className={`h-8 text-xs ${p.href && !isSafeUrl(p.href) ? "border-destructive" : ""}`}
									aria-label={t("link")}
								/>
								)}
							</div>
						</li>
					))}
				</ul>
			)}
			{parsed.length > 0 && !pasteValid && <p className="text-sm text-destructive">{t("invalidUrl")}</p>}
		</FieldGroup>
	);

	const setParam = (key: string, value: string) => setShield({ ...shield, params: { ...shield.params, [key]: value } });
	const shieldPanel = (
		<FieldGroup className="gap-4">
			<div className="grid gap-4 sm:grid-cols-2">
				<Field>
					<FieldLabel>{t("source")}</FieldLabel>
					<Select value={shield.source} onValueChange={(v) => setShield({ ...shield, source: v as ShieldSource, params: {}, color: v === "static" ? shield.color || "blue" : "" })}>
						<SelectTrigger className="w-full">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{SHIELD_SOURCES.map((s) => (
								<SelectItem key={s} value={s}>
									{t(`sources.${s}`)}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</Field>
				<Field>
					<FieldLabel>{t("style")}</FieldLabel>
					<Select value={shield.style} onValueChange={(v) => setShield({ ...shield, style: v as ShieldConfig["style"] })}>
						<SelectTrigger className="w-full">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{SHIELD_STYLES.map((s) => (
								<SelectItem key={s} value={s}>
									{s}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</Field>
				{SHIELD_PARAMS[shield.source].map((p) =>
					p === "period" ? (
						<Field key={p}>
							<FieldLabel>{t("params.period")}</FieldLabel>
							<Select value={shield.params.period ?? "month"} onValueChange={(v) => setParam("period", v)}>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{(["week", "month", "year"] as const).map((v) => (
										<SelectItem key={v} value={v}>
											{t(`periods.${v}`)}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</Field>
					) : (
						<Field key={p} className={p === "url" ? "sm:col-span-2" : ""}>
							<FieldLabel htmlFor={`p-${p}`}>{t(`params.${p}`)}</FieldLabel>
							<Input
								id={`p-${p}`}
								value={shield.params[p] ?? ""}
								onChange={(e) => setParam(p, e.target.value)}
								placeholder={{ repo: "owner/repo", workflow: "ci.yml", branch: "main", package: "react", url: "https://…", period: "" }[p]}
							/>
						</Field>
					),
				)}
				<Field>
					<FieldLabel htmlFor="s-label">{t("label")}</FieldLabel>
					<Input id="s-label" value={shield.label ?? ""} onChange={(e) => setShield({ ...shield, label: e.target.value })} placeholder={shield.source === "static" ? "build" : t("optional")} />
				</Field>
				{shield.source === "static" && (
					<Field>
						<FieldLabel htmlFor="s-message">{t("message")}</FieldLabel>
						<Input id="s-message" value={shield.message ?? ""} onChange={(e) => setShield({ ...shield, message: e.target.value })} placeholder="passing" />
					</Field>
				)}
				<Field>
					<FieldLabel htmlFor="s-color">{t("color")}</FieldLabel>
					<Input id="s-color" value={shield.color ?? ""} onChange={(e) => setShield({ ...shield, color: e.target.value })} placeholder="brightgreen / #4c1" />
				</Field>
				<Field>
					<FieldLabel htmlFor="s-lcolor">{t("labelColor")}</FieldLabel>
					<Input id="s-lcolor" value={shield.labelColor ?? ""} onChange={(e) => setShield({ ...shield, labelColor: e.target.value })} placeholder="#555" />
				</Field>
				<Field>
					<FieldLabel htmlFor="s-name">{t("name")}</FieldLabel>
					<Input id="s-name" value={shieldName} onChange={(e) => setShieldName(e.target.value)} placeholder={t(`sources.${shield.source}`)} />
				</Field>
				<Field>
					<FieldLabel htmlFor="s-href">{t("shieldLink")}</FieldLabel>
					<Input id="s-href" value={shieldHref} onChange={(e) => setShieldHref(e.target.value)} placeholder="https://github.com/owner/repo" />
				</Field>
			</div>
			<div className="flex min-h-16 items-center justify-center rounded-lg border bg-muted/40 p-4">
				{/* eslint-disable-next-line @next/next/no-img-element */}
				{shieldPath ? <img src={shieldPath} alt={t("shieldPreview")} className="max-w-full" /> : <span className="text-sm text-muted-foreground">{t("shieldPreview")}</span>}
			</div>
		</FieldGroup>
	);

	const htmlPanel = (
		<FieldGroup className="gap-4">
			<Field>
				<FieldLabel htmlFor="h-name">{t("name")}</FieldLabel>
				<Input id="h-name" value={htmlName} onChange={(e) => setHtmlName(e.target.value)} />
			</Field>
			<Field>
				<FieldLabel htmlFor="h-code">{t("htmlLabel")}</FieldLabel>
				<Textarea id="h-code" rows={6} className="font-mono text-xs" value={htmlCode} onChange={(e) => setHtmlCode(e.target.value)} />
				<FieldDescription>{t("htmlHint")}</FieldDescription>
			</Field>
			<div className="flex min-h-16 items-center justify-center rounded-lg border bg-muted/40 p-4">
				{sanitizeHtml(htmlCode) ? <HtmlPreview html={htmlCode} /> : <span className="text-sm text-destructive">{t("invalidHtml")}</span>}
			</div>
		</FieldGroup>
	);

	const manualPanel = (
		<FieldGroup className="gap-4">
			<div className="grid gap-4 sm:grid-cols-2">
				<Field className="sm:col-span-2">
					<FieldLabel htmlFor="m-name">{t("name")}</FieldLabel>
					<Input id="m-name" value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} />
				</Field>
				<Field className="sm:col-span-2">
					<FieldLabel htmlFor="m-href">{t("link")}</FieldLabel>
					<Input id="m-href" value={manual.href} onChange={(e) => setManual({ ...manual, href: e.target.value })} placeholder="https://…" />
				</Field>
				<Field>
					<FieldLabel htmlFor="m-img">{t("imageLight")}</FieldLabel>
					<Input id="m-img" value={manual.imgLight} onChange={(e) => setManual({ ...manual, imgLight: e.target.value })} placeholder="https://…" />
				</Field>
				<Field>
					<FieldLabel htmlFor="m-dark">{t("imageDark")}</FieldLabel>
					<Input id="m-dark" value={manual.imgDark} onChange={(e) => setManual({ ...manual, imgDark: e.target.value })} placeholder="https://…" />
				</Field>
				<Field>
					<FieldLabel htmlFor="m-w">{t("width")}</FieldLabel>
					<Input id="m-w" inputMode="numeric" value={manual.width} onChange={(e) => setManual({ ...manual, width: e.target.value.replace(/\D/g, "") })} placeholder="250" />
				</Field>
				<Field>
					<FieldLabel htmlFor="m-h">{t("height")}</FieldLabel>
					<Input id="m-h" inputMode="numeric" value={manual.height} onChange={(e) => setManual({ ...manual, height: e.target.value.replace(/\D/g, "") })} placeholder="54" />
				</Field>
				{!manual.imgDark.trim() && (
					<Field className="sm:col-span-2">
						<FieldLabel>{t("adapt")}</FieldLabel>
						<Select value={manual.adapt} onValueChange={(v) => setManual({ ...manual, adapt: v as Manual["adapt"] })}>
							<SelectTrigger className="w-full">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="auto">{t("adapts.auto")}</SelectItem>
								<SelectItem value="none">{t("adapts.none")}</SelectItem>
								<SelectItem value="invert-dark">{t("adapts.invert-dark")}</SelectItem>
								<SelectItem value="invert-light">{t("adapts.invert-light")}</SelectItem>
							</SelectContent>
						</Select>
						<FieldDescription>{t("adaptHint")}</FieldDescription>
					</Field>
				)}
				<Field className="sm:col-span-2">
					<FieldLabel>{t("rel")}</FieldLabel>
					<Select value={manual.rel || "none"} onValueChange={(v) => setManual({ ...manual, rel: v === "none" ? "" : v })}>
						<SelectTrigger className="w-full">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="none">{t("relNone")}</SelectItem>
							<SelectItem value="nofollow">nofollow</SelectItem>
							<SelectItem value="sponsored">sponsored</SelectItem>
							<SelectItem value="ugc">ugc</SelectItem>
						</SelectContent>
					</Select>
				</Field>
			</div>
			{manual.imgLight && isSafeUrl(manual.imgLight) && (
				<div className="flex min-h-16 items-center justify-center rounded-lg border bg-muted/40 p-4">
					{/* eslint-disable-next-line @next/next/no-img-element */}
					<img src={manual.imgLight} alt="" className="max-h-16 max-w-full" />
				</div>
			)}
			{(manual.href || manual.imgLight) && !manualValid && <p className="text-sm text-destructive">{t("invalidUrl")}</p>}
		</FieldGroup>
	);

	let submit: (() => void) | null = null;
	let valid = false;
	let label = t("save");
	if (tab === "paste") {
		submit = submitPaste;
		valid = pasteValid;
		label = t("addCount", { count: Math.max(parsed.length, 1) });
	} else if (tab === "manual") {
		submit = submitManual;
		valid = Boolean(manualValid);
	} else if (tab === "shield") {
		submit = submitShield;
		valid = Boolean(shieldValid);
	} else if (tab === "html") {
		submit = () => void save([{ kind: "html", name: htmlName.trim(), html: htmlCode, height: measureHtmlHeight(htmlCode), visible: badge?.visible }]);
		valid = Boolean(htmlName.trim() && sanitizeHtml(htmlCode));
	}

	return (
		<>
			<DialogHeader>
				<DialogTitle>{editing ? t("editTitle") : t("title")}</DialogTitle>
				{editing && <DialogDescription>{badge.name}</DialogDescription>}
			</DialogHeader>
			{editing ? (
				<div className="py-2">{badge.kind === "shield" ? shieldPanel : badge.kind === "html" ? htmlPanel : manualPanel}</div>
			) : (
				<Tabs value={tab} onValueChange={setTab} className="gap-4 py-2">
					<TabsList className="w-full">
						<TabsTrigger value="paste">{t("tabs.paste")}</TabsTrigger>
						<TabsTrigger value="shield">{t("tabs.shield")}</TabsTrigger>
						<TabsTrigger value="manual">{t("tabs.manual")}</TabsTrigger>
					</TabsList>
					<TabsContent value="paste">{pastePanel}</TabsContent>
					<TabsContent value="shield">{shieldPanel}</TabsContent>
					<TabsContent value="manual">{manualPanel}</TabsContent>
				</Tabs>
			)}
			{error && <p className="text-sm text-destructive">{error}</p>}
			{submit && (
				<DialogFooter>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						{tw("cancel")}
					</Button>
					<Button onClick={submit} disabled={!valid || busy}>
						{busy && <Spinner />}
						{label}
					</Button>
				</DialogFooter>
			)}
		</>
	);
}
