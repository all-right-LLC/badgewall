import type { Metadata } from "next";
import NextLink from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, BadgeCheck, Braces, Cloud, Code2, EyeOff, FileCode2, HeartPulse, KeyRound, Moon, Scale, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { site } from "@/config/site";
import { snippets } from "@/lib/snippets";
import { DemoWall } from "@/components/site/demo-wall";
import { CodeTabs } from "@/components/site/code-tabs";
import { JsonLd } from "@/components/site/json-ld";
import { GitHubIcon } from "@/components/icons";
import { pageMetadata } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "Metadata" });
	return pageMetadata({ locale, path: "/", title: t("title"), description: t("description"), absoluteTitle: true });
}

const FEATURES = [
	{ key: "crawlers", icon: ScanSearch },
	{ key: "shields", icon: BadgeCheck },
	{ key: "health", icon: HeartPulse },
	{ key: "signed", icon: KeyRound },
	{ key: "themes", icon: Moon },
	{ key: "readme", icon: FileCode2 },
] as const;

const OPEN = [
	{ key: "mit", icon: Scale },
	{ key: "deploy", icon: Cloud },
	{ key: "free", icon: Sparkles },
	{ key: "private", icon: EyeOff },
	{ key: "signed", icon: ShieldCheck },
	{ key: "api", icon: Braces },
] as const;

const FAQ_KEYS = ["free", "seo", "nofollow", "images", "selfhost", "tracking"] as const;

const H2 = "text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.1] font-black tracking-tight text-balance text-brand";

export default async function HomePage({ params }: Props) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations("Home");
	const s = snippets(site.url, "a1b2c3d4e5f6");
	const md = `[![Featured on Launchboard](https://launchboard.example/badge.svg)](https://launchboard.example/p/my-app)
[![stars](${site.url}/badge/github/stars/owner/repo.svg)](https://github.com/owner/repo)`;

	return (
		<>
			<JsonLd
				data={[
					{ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Badgewall", url: site.url, applicationCategory: "DeveloperApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" }, publisher: { "@type": "Organization", name: site.company, url: site.companyUrl }, license: "https://opensource.org/licenses/MIT" },
					{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ_KEYS.map((k) => ({ "@type": "Question", name: t(`faq.${k}.q`), acceptedAnswer: { "@type": "Answer", text: t(`faq.${k}.a`) } })) },
				]}
			/>

			{/* 首屏：點陣底、大標題、示範牆 */}
			<section className="relative overflow-hidden">
				<div className="dot-grid pointer-events-none absolute inset-0" aria-hidden />
				<div className="relative mx-auto max-w-6xl px-4 pt-20 pb-12 text-center sm:px-6 sm:pt-28">
					<p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-4 py-1.5 text-sm font-bold text-sub backdrop-blur">
						<span className="size-1.5 rounded-full bg-dot" />
						{t("eyebrow")}
					</p>
					<h1 className="mx-auto mt-6 max-w-4xl text-[clamp(3rem,9vw,6.5rem)] leading-[0.95] font-black tracking-[-0.04em] whitespace-pre-line text-brand">
						{t("title")}
					</h1>
					<p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-sub sm:text-xl">{t("intro")}</p>
					<div className="mt-9 flex flex-wrap items-center justify-center gap-3">
						<NextLink href="/app" className="inline-flex h-13 items-center gap-2 rounded-2xl bg-ink px-6 font-extrabold text-paper transition-transform hover:-translate-y-0.5">
							{t("cta")}
							<ArrowRight className="size-4" />
						</NextLink>
						<Link href="/docs" className="inline-flex h-13 items-center gap-2 rounded-2xl bg-surface px-6 font-bold text-ink ring-1 ring-line transition-transform hover:-translate-y-0.5">
							{t("ctaSecondary")}
						</Link>
					</div>
					<p className="mt-4 text-sm font-semibold text-sub">{t("heroNote")}</p>
				</div>
				<div className="relative mx-auto max-w-6xl px-4 pb-24 sm:px-6">
					<div className="rounded-[32px] bg-surface p-6 shadow-[0_30px_80px_-30px_rgb(20_24_40/0.25)] ring-1 ring-line sm:p-10">
						<div className="mb-6 flex items-center gap-2" aria-hidden>
							<span className="size-3 rounded-full bg-[#ff5f57]" />
							<span className="size-3 rounded-full bg-[#febc2e]" />
							<span className="size-3 rounded-full bg-[#28c840]" />
							<span className="ml-3 truncate rounded-full bg-paper px-3 py-1 font-mono text-xs text-sub">your-product.com</span>
						</div>
						<DemoWall />
						<p className="mt-6 text-center text-sm font-bold text-sub">{t("demoCaption")}</p>
					</div>
				</div>
			</section>

			{/* 三個步驟 */}
			<section className="border-y border-line bg-surface/50">
				<div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
					<h2 className={`${H2} text-center`}>{t("stepsTitle")}</h2>
					<ol className="mt-14 grid gap-4 md:grid-cols-3">
						{(["create", "add", "embed"] as const).map((k, i) => (
							<li key={k} className="rounded-3xl border border-line bg-surface p-7">
								<span className="flex size-10 items-center justify-center rounded-2xl bg-brand text-lg font-black text-on-brand">{i + 1}</span>
								<h3 className="mt-5 text-xl font-black tracking-tight text-ink">{t(`steps.${k}.title`)}</h3>
								<p className="mt-2 leading-relaxed text-sub">{t(`steps.${k}.body`)}</p>
							</li>
						))}
					</ol>
				</div>
			</section>

			{/* 特色 */}
			<section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
				<h2 className={`${H2} mx-auto max-w-3xl text-center`}>{t("featuresTitle")}</h2>
				<ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{FEATURES.map(({ key, icon: Icon }, i) => (
						<li key={key} className={`rounded-3xl border border-line p-7 ${i === 0 ? "bg-cream/70 sm:col-span-2 lg:col-span-1" : "bg-surface"}`}>
							<Icon className="size-7 text-dot" />
							<h3 className="mt-5 text-xl font-black tracking-tight text-ink">{t(`features.${key}.title`)}</h3>
							<p className="mt-2 leading-relaxed text-sub">{t(`features.${key}.body`)}</p>
						</li>
					))}
				</ul>
			</section>

			{/* 嵌入方式 */}
			<section className="border-y border-line bg-surface/50">
				<div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
					<div>
						<Code2 className="size-8 text-dot" />
						<h2 className={`${H2} mt-5`}>{t("codeTitle")}</h2>
						<p className="mt-4 text-lg leading-relaxed text-sub">{t("codeBody")}</p>
					</div>
					<CodeTabs
						tabs={[
							{ key: "next", label: t("codeTabs.next"), code: s.next },
							{ key: "php", label: t("codeTabs.php"), code: s.php },
							{ key: "script", label: t("codeTabs.script"), code: s.scriptTarget },
							{ key: "md", label: t("codeTabs.markdown"), code: md },
						]}
					/>
				</div>
			</section>

			{/* 常見問題 */}
			<section className="mx-auto max-w-3xl px-4 pt-24 sm:px-6">
				<h2 className={`${H2} text-center`}>{t("faqTitle")}</h2>
				<div className="mt-10 divide-y divide-line rounded-3xl border border-line bg-surface">
					{FAQ_KEYS.map((key) => (
						<details key={key} className="group px-6 py-4">
							<summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-extrabold text-ink">
								{t(`faq.${key}.q`)}
								<span className="text-xl text-sub transition-transform group-open:rotate-45" aria-hidden>
									+
								</span>
							</summary>
							<p className="mt-3 leading-relaxed text-sub">{t(`faq.${key}.a`)}</p>
						</details>
					))}
				</div>
			</section>

			{/* 開源、免費 */}
			<section className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
				<div className="relative overflow-hidden rounded-[32px] bg-[#1b2550] px-6 py-12 text-[#f4f3ef] sm:p-12 lg:p-16">
					<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgb(255_90_78/0.22),transparent_60%)]" aria-hidden />
					<div className="relative mx-auto max-w-2xl text-center">
						<h2 className="text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.1] font-black tracking-tight text-balance">{t("openTitle")}</h2>
						<p className="mt-4 text-[17px] leading-relaxed text-[#f4f3ef]/75">{t("openBody")}</p>
					</div>
					<ul className="relative mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{OPEN.map(({ key, icon: Icon }) => (
							<li key={key} className="rounded-3xl bg-white/[0.07] p-6 ring-1 ring-white/10">
								<Icon className="size-6 text-[#ff8a7f]" />
								<h3 className="mt-4 text-lg font-black tracking-tight">{t(`open.${key}.title`)}</h3>
								<p className="mt-2 text-[15px] leading-relaxed text-[#f4f3ef]/70">{t(`open.${key}.body`)}</p>
							</li>
						))}
					</ul>
				</div>
			</section>

			{/* 開始使用 */}
			<section id="get-started" className="relative overflow-hidden pb-28">
				<div className="dot-grid pointer-events-none absolute inset-0 rotate-180" aria-hidden />
				<div className="relative mx-auto w-full max-w-xl px-4">
					<div className="rounded-[32px] bg-surface/85 p-6 shadow-[0_30px_80px_-30px_rgb(20_24_40/0.35)] ring-1 ring-line backdrop-blur-xl sm:p-10">
						<div className="mb-8 text-center">
							<h2 className="text-[clamp(2rem,4.5vw,2.75rem)] leading-[1.1] font-black tracking-tight text-brand">{t("startTitle")}</h2>
							<p className="mt-3 text-[15px] leading-relaxed font-semibold text-sub">{t("startBody")}</p>
						</div>
						<div className="grid gap-3">
							<NextLink href="/app" className="flex h-14 items-center gap-3 rounded-2xl bg-ink px-5 font-extrabold text-paper transition-transform hover:-translate-y-0.5">
								<Sparkles className="size-5 shrink-0" />
								<span className="flex-1">{t("startWeb")}</span>
								<ArrowRight className="size-4" />
							</NextLink>
							<a href={site.deployUrl} className="flex h-14 items-center gap-3 rounded-2xl bg-paper px-5 font-bold text-ink ring-1 ring-line transition-transform hover:-translate-y-0.5">
								<Cloud className="size-5 shrink-0" />
								<span className="flex-1">{t("startDeploy")}</span>
								<ArrowRight className="size-4" />
							</a>
							<a href={site.github} className="flex h-14 items-center gap-3 rounded-2xl bg-paper px-5 font-bold text-ink ring-1 ring-line transition-transform hover:-translate-y-0.5">
								<GitHubIcon className="size-5 shrink-0" />
								<span className="flex-1">{t("startGithub")}</span>
								<ArrowRight className="size-4" />
							</a>
						</div>
					</div>
				</div>
			</section>
		</>
	);
}
