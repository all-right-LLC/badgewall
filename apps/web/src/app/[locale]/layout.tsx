import type { Metadata } from "next";
import { Geist_Mono, Nunito } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { site } from "@/config/site";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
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
			<body className="bg-paper font-sans text-ink antialiased">
				<NextIntlClientProvider>
					<SiteHeader />
					<main>{children}</main>
					<SiteFooter />
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
