import NextLink from "next/link";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { site } from "@/config/site";
import { Wordmark } from "@/components/logo";
import { LocaleSwitcher } from "./locale-switcher";

export async function SiteHeader() {
	const t = await getTranslations("Nav");
	return (
		<header className="sticky top-0 z-40 border-b border-line bg-paper/80 backdrop-blur-xl">
			<div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
				<Link href="/" className="text-xl text-brand">
					<Wordmark />
				</Link>
				<nav className="ml-auto flex items-center gap-1 text-[15px] font-bold text-sub">
					<Link href="/docs" className="rounded-full px-3 py-2 hover:text-ink">
						{t("docs")}
					</Link>
					<a href={site.github} className="hidden rounded-full px-3 py-2 hover:text-ink sm:block">
						{t("github")}
					</a>
					<LocaleSwitcher label={t("language")} />
					<NextLink href="/app" className="ml-1 rounded-full bg-brand px-4 py-2 font-extrabold text-on-brand transition-transform hover:-translate-y-0.5">
						{t("dashboard")}
					</NextLink>
				</nav>
			</div>
		</header>
	);
}
