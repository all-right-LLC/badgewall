import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

export default async function NotFound() {
	const t = await getTranslations("NotFound");
	return (
		<div className="mx-auto flex max-w-xl flex-col items-center px-4 py-32 text-center">
			<p className="text-7xl font-black text-brand">
				404<span className="text-dot">.</span>
			</p>
			<p className="mt-4 text-lg text-sub">{t("body")}</p>
			<Link href="/" className="mt-8 rounded-2xl bg-ink px-6 py-3 font-extrabold text-paper">
				{t("home")}
			</Link>
		</div>
	);
}
