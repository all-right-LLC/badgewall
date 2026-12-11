import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "../globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
	title: { default: "Badgewall", template: "%s · Badgewall" },
	robots: { index: false, follow: false },
	icons: { icon: "/favicon.svg" },
};

/** 控制台的根版面（沒有語言前綴，語言記在 cookie） */
export default async function ConsoleRootLayout({ children }: { children: React.ReactNode }) {
	const locale = await getLocale();
	return (
		<html lang={locale} className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
			<body className="font-sans antialiased">
				<ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
					<NextIntlClientProvider>
						<TooltipProvider>{children}</TooltipProvider>
						<Toaster position="top-center" />
					</NextIntlClientProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
