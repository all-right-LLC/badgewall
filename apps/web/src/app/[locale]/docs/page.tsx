import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { site } from "@/config/site";
import { sdkSnippets, snippets } from "@/lib/snippets";
import { pageMetadata } from "@/lib/seo";
import { CodeTabs } from "@/components/site/code-tabs";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { locale } = await params;
	const t = await getTranslations({ locale, namespace: "Metadata" });
	return pageMetadata({ locale, path: "/docs", title: t("docsTitle"), description: t("docsDescription") });
}

const SECTIONS = ["quick", "html", "sdk", "cli", "json", "script", "readme", "shields", "selfhost", "api"] as const;
const VARS = ["APP_URL", "ADMIN_EMAIL", "BETTER_AUTH_SECRET", "SIGNING_KEY", "EMAIL", "GITHUB_CLIENT_ID", "GITHUB_TOKEN", "SAFE_BROWSING_KEY", "TURNSTILE_SITE_KEY"] as const;

function Code({ children }: { children: string }) {
	return (
		<pre className="overflow-x-auto rounded-2xl bg-code p-5 font-mono text-[13px] leading-relaxed text-on-code" dir="ltr">
			<code>{children}</code>
		</pre>
	);
}

export default async function DocsPage({ params }: Props) {
	const { locale } = await params;
	setRequestLocale(locale);
	const t = await getTranslations("Docs");
	const id = "{id}";
	const s = snippets(site.url, id);
	const sdk = sdkSnippets(site.url, id);
	const shields = [
		`${site.url}/badge/build-passing-brightgreen.svg`,
		`${site.url}/badge/github/stars/owner/repo.svg`,
		`${site.url}/badge/github/forks/owner/repo.svg`,
		`${site.url}/badge/github/release/owner/repo.svg`,
		`${site.url}/badge/github/license/owner/repo.svg`,
		`${site.url}/badge/github/actions/owner/repo/ci.yml.svg?branch=main`,
		`${site.url}/badge/npm/v/package.svg`,
		`${site.url}/badge/npm/dm/package.svg`,
		`${site.url}/badge/endpoint.svg?url=https://example.com/badge.json`,
	];
	const endpoints: [string, string][] = [
		[`/w/${id}.html?theme=`, t("endpoints.html")],
		[`/w/${id}.json`, t("endpoints.json")],
		[`/w/${id}.js`, t("endpoints.js")],
		[`/w/${id}.md`, t("endpoints.md")],
		[`/w/${id}.svg`, t("endpoints.svg")],
		["/b/{badgeId}.svg", t("endpoints.badge")],
		["/badge/{label}-{message}-{color}.svg", t("endpoints.static")],
		["/api/public-key", "Ed25519"],
	];

	const H2 = "scroll-mt-24 text-3xl font-black tracking-tight text-brand";
	return (
		<div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[200px_1fr]">
			<aside className="hidden lg:block">
				<nav className="sticky top-24 flex flex-col gap-2 text-sm font-bold text-sub">
					<span className="mb-1 text-xs tracking-wider text-sub/70 uppercase">{t("toc")}</span>
					{SECTIONS.map((k) => (
						<a key={k} href={`#${k}`} className="hover:text-ink">
							{t(`sections.${k}.title`)}
						</a>
					))}
				</nav>
			</aside>
			<article className="flex min-w-0 flex-col gap-14">
				<header>
					<h1 className="text-5xl font-black tracking-tight text-brand">{t("title")}</h1>
					<p className="mt-4 text-lg leading-relaxed text-sub">{t("intro", { id })}</p>
				</header>

				<section id="quick" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.quick.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.quick.body")}</p>
				</section>

				<section id="html" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.html.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.html.body")}</p>
					<CodeTabs
						tabs={[
							{ key: "next", label: "Next.js", code: s.next },
							{ key: "astro", label: "Astro", code: s.astro },
							{ key: "php", label: "PHP", code: s.php },
							{ key: "wordpress", label: "WordPress", code: s.wordpress },
							{ key: "node", label: "Node.js", code: s.node },
							{ key: "python", label: "Python", code: s.python },
							{ key: "curl", label: "curl", code: s.curl },
						]}
					/>
					<h3 className="mt-2 text-xl font-black tracking-tight text-ink">{t("theme.title")}</h3>
					<p className="leading-relaxed text-sub">{t("theme.body")}</p>
					<Code>{`${site.url}/w/${id}.html?theme=dark\n${site.url}/w/${id}.js?theme=light\n${site.url}/w/${id}.svg?theme=dark`}</Code>
				</section>

				<section id="sdk" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.sdk.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.sdk.body")}</p>
					<Code>{`npm install badgewall\n\nimport { getWallHtml } from "badgewall";\nconst html = await getWallHtml("${id}", { publicKey: "…", theme: "dark" });`}</Code>
					<CodeTabs
						tabs={[
							{ key: "react", label: "React / Next.js", code: sdk.react },
							{ key: "vue", label: "Vue / Nuxt", code: sdk.vue },
							{ key: "astro", label: "Astro", code: sdk.astro },
							{ key: "svelte", label: "SvelteKit", code: sdk.svelte },
						]}
					/>
				</section>

				<section id="cli" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.cli.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.cli.body")}</p>
					<Code>{sdk.cli}</Code>
					<Code>{`# .github/workflows/badges.yml — rebuild daily
on:
  schedule: [{ cron: "0 3 * * *" }]
  workflow_dispatch:`}</Code>
				</section>

				<section id="json" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.json.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.json.body")}</p>
					<Code>{s.json}</Code>
					<Code>{`// Verify the signature (Node 20+, browsers, Workers)
const { publicKey } = await fetch("${site.url}/api/public-key").then((r) => r.json());
const res = await fetch("${site.url}/w/${id}.json");
const body = await res.text();
const sig = /ed25519=([^;]+)/.exec(res.headers.get("badgewall-signature") ?? "")?.[1];
const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(publicKey), (c) => c.charCodeAt(0)), "Ed25519", false, ["verify"]);
const ok = sig && (await crypto.subtle.verify("Ed25519", key, Uint8Array.from(atob(sig), (c) => c.charCodeAt(0)), new TextEncoder().encode(body)));
if (!ok) throw new Error("Badgewall: bad signature");
const wall = JSON.parse(body);`}</Code>
				</section>

				<section id="script" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.script.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.script.body")}</p>
					<Code>{`${s.script}\n\n<!-- or -->\n${s.scriptTarget}`}</Code>
				</section>

				<section id="readme" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.readme.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.readme.body")}</p>
					<Code>{`curl ${site.url}/w/${id}.md\n\n${s.svg}`}</Code>
				</section>

				<section id="shields" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.shields.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.shields.body")}</p>
					<Code>{shields.join("\n")}</Code>
				</section>

				<section id="selfhost" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.selfhost.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.selfhost.body")}</p>
					<a href={site.deployUrl} className="self-start">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare" height={32} />
					</a>
					<div className="overflow-x-auto rounded-2xl border border-line bg-surface">
						<table className="w-full text-left text-sm">
							<tbody className="divide-y divide-line">
								{VARS.map((v) => (
									<tr key={v}>
										<td className="px-4 py-3 align-top font-mono text-xs font-bold whitespace-nowrap text-ink">{v}</td>
										<td className="px-4 py-3 text-sub">{t(`vars.${v}`)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<p className="leading-relaxed text-sub">{t("sections.selfhost.settings")}</p>
					<Code>{`git clone ${site.github}
cd badgewall/apps/web && pnpm install
pnpm exec wrangler d1 create badgewall        # put the id into wrangler.jsonc
pnpm exec wrangler secret put BETTER_AUTH_SECRET
node scripts/generate-signing-key.mjs          # optional
pnpm exec wrangler secret put SIGNING_KEY      # optional
pnpm run deploy`}</Code>
				</section>

				<section id="api" className="flex flex-col gap-4">
					<h2 className={H2}>{t("sections.api.title")}</h2>
					<p className="leading-relaxed text-sub">{t("sections.api.body")}</p>
					<div className="overflow-x-auto rounded-2xl border border-line bg-surface">
						<table className="w-full text-left text-sm">
							<thead className="bg-paper text-xs text-sub">
								<tr>
									<th className="px-4 py-2 font-bold">{t("endpoint")}</th>
									<th className="px-4 py-2 font-bold">{t("returns")}</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-line">
								{endpoints.map(([path, desc]) => (
									<tr key={path}>
										<td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-ink">GET {path}</td>
										<td className="px-4 py-3 text-sub">{desc}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</section>
			</article>
		</div>
	);
}
