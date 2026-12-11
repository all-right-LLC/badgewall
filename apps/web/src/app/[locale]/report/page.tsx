import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ReportForm } from "@/components/site/report-form";
import { config, getEnv } from "@/server/env";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ wall?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "Report" });
	return { title: t("title"), robots: { index: false } };
}

export default async function ReportPage({ params, searchParams }: Props) {
	const { locale } = await params;
	setRequestLocale(locale);
	const { wall } = await searchParams;
	const t = await getTranslations("Report");
	return (
		<div className="mx-auto max-w-xl px-4 py-20 sm:px-6">
			<h1 className="text-4xl font-black tracking-tight text-brand">{t("title")}</h1>
			<p className="mt-3 leading-relaxed text-sub">{t("body")}</p>
			<ReportForm wallId={wall ?? ""} turnstileSiteKey={config(getEnv()).turnstileSiteKey} />
		</div>
	);
}
