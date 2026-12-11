import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { site } from "@/config/site";
import { Wordmark } from "@/components/logo";
import { CookieSettings } from "@/components/site/cookie-settings";
import { analyticsEnabled } from "@/lib/consent";

export async function SiteFooter() {
	const t = await getTranslations("Nav");
	return (
		<footer className="border-t border-line">
			<div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-sm text-sub sm:flex-row sm:items-center sm:px-6">
				<div className="flex flex-col gap-1">
					<Wordmark className="text-lg text-brand" />
					<p>
						{t.rich("madeBy", {
							company: (chunks) => (
								<a href={site.companyUrl} className="font-bold hover:text-ink">
									{chunks}
								</a>
							),
						})}
					</p>
				</div>
				<nav className="flex flex-wrap gap-x-5 gap-y-2 font-bold sm:ml-auto">
					<Link href="/docs" className="hover:text-ink">
						{t("docs")}
					</Link>
					<a href={site.github} className="hover:text-ink">
						{t("github")}
					</a>
					<Link href="/privacy" className="hover:text-ink">
						{t("privacy")}
					</Link>
					<Link href="/terms" className="hover:text-ink">
						{t("terms")}
					</Link>
					{analyticsEnabled && <CookieSettings label={t("cookies")} />}
				</nav>
			</div>
		</footer>
	);
}
