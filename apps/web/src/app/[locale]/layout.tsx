import type { Metadata } from "next";
import { Geist_Mono, Nunito } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { site } from "@/config/site";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { ConsentBanner } from "@/components/site/consent-banner";
import { analyticsEnabled } from "@/lib/consent";
import "../globals.css";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"], weight: ["400", "600", "700", "800", "900"] });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export function generateStaticParams() {
	return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "Metadata" });
	return {
		metadataBase: new URL(site.url),
		title: { default: t("title"), template: "%s · Badgewall" },
		description: t("description"),
		icons: { icon: "/favicon.svg" },
		openGraph: { siteName: "Badgewall", type: "website", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Badgewall — One embed. Every badge." }] },
		twitter: { card: "summary_large_image", images: ["/og.png"] },
	};
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
	const { locale } = await params;
	if (!hasLocale(routing.locales, locale)) notFound();
	setRequestLocale(locale);
	return (
		<html lang={locale} className={`site ${nunito.variable} ${mono.variable}`} style={{ colorScheme: "light dark" }}>
			{analyticsEnabled && (
				<head>
					{/* 正式站才載入 Zaraz（GA4）；Worker 的回應 Cloudflare 不會自動注入，所以在這裡載。控制台和嵌入端點都不載 */}
					{/* eslint-disable-next-line @next/next/no-sync-scripts -- Zaraz 官方的載入方式，要比頁面自己的程式先跑 */}
					<script src="/cdn-cgi/zaraz/i.js" referrerPolicy="origin" />
				</head>
			)}
			<body className="bg-paper font-sans text-ink antialiased">
				<NextIntlClientProvider>
					<SiteHeader />
					<main>{children}</main>
					<SiteFooter />
					{analyticsEnabled && <ConsentBanner />}
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
