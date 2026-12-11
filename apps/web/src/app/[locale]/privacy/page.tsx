import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { site } from "@/config/site";
import { pageMetadata } from "@/lib/seo";
import { Markdown } from "@/components/site/markdown";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "Metadata" });
	return pageMetadata({ locale, path: "/privacy", title: t("privacyTitle"), description: t("description") });
}

export default async function PrivacyPage({ params }: Props) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations("Legal");
	const m = await getTranslations("Metadata");
	return (
		<article className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
			<h1 className="text-5xl font-black tracking-tight text-brand">{m("privacyTitle")}</h1>
			<p className="mt-3 text-sm font-semibold text-sub">{t("updated", { date: site.legalUpdated })}</p>
			<div className="mt-8">
				<Markdown source={t("privacy", { email: site.supportEmail })} />
			</div>
		</article>
	);
}
