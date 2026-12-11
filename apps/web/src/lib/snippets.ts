import type { WallSettings } from "./model";

/**
 * 各種嵌入方式的程式碼範例（控制台、落地頁、文件共用）。
 * 範例是給使用者複製的，裡面的註解用英文。theme 有值時網址加上 ?theme=。
 */
export const HTML_STACKS = ["next", "astro", "php", "wordpress", "node", "python", "url"] as const;
export type HtmlStack = (typeof HTML_STACKS)[number];

export function embedUrl(appUrl: string, id: string, ext: "html" | "js" | "json" | "md" | "svg", theme?: WallSettings["theme"] | null) {
	return `${appUrl}/w/${id}.${ext}${theme ? `?theme=${theme}` : ""}`;
}

export const SDK_STACKS = ["react", "vue", "astro", "svelte", "cli"] as const;
export type SdkStack = (typeof SDK_STACKS)[number];

/** npm 套件 badgewall 的用法（自架的人會多帶 baseUrl） */
export function sdkSnippets(appUrl: string, id: string, theme?: WallSettings["theme"] | null): Record<SdkStack, string> {
	const self = appUrl.replace(/\/+$/, "") !== "https://badgewall.dev";
	const jsxProps = [`id="${id}"`, theme ? `theme="${theme}"` : "", self ? `baseUrl="${appUrl}"` : ""].filter(Boolean).join(" ");
	const jsOpts = [theme ? `theme: "${theme}"` : "", self ? `baseUrl: "${appUrl}"` : ""].filter(Boolean).join(", ");
	const cliOpts = [theme ? `--theme ${theme}` : "", self ? `--base-url ${appUrl}` : ""].filter(Boolean).join(" ");
	return {
		react: `// npm install badgewall
import { Badgewall } from "badgewall/react";

// Server component (Next.js App Router, React Server Components)
export function Footer() {
  return <Badgewall ${jsxProps} />;
}`,
		vue: `<!-- npm install badgewall -->
<script setup>
import { Badgewall } from "badgewall/vue";
</script>

<template>
  <Badgewall ${jsxProps} />
</template>`,
		astro: `---
// npm install badgewall
import Badgewall from "badgewall/astro";
---
<Badgewall ${jsxProps} />`,
		svelte: `// npm install badgewall
// src/routes/+layout.server.js
import { getWallHtml } from "badgewall";
export const load = async () => ({ badges: await getWallHtml("${id}"${jsOpts ? `, { ${jsOpts} }` : ""}) });

<!-- src/routes/+layout.svelte -->
<script>
  import Badgewall from "badgewall/svelte";
  export let data;
</script>
<Badgewall html={data.badges} />`,
		cli: `<!-- In your template -->
<!-- badgewall:start -->
<!-- badgewall:end -->

# After your build (e.g. in CI, daily)
npx badgewall fetch ${id} --inject public/index.html${cliOpts ? ` ${cliOpts}` : ""}`,
	};
}

export function snippets(appUrl: string, id: string, siteUrl?: string | null, theme?: WallSettings["theme"] | null) {
	const html = embedUrl(appUrl, id, "html", theme);
	const js = embedUrl(appUrl, id, "js", theme);
	const json = embedUrl(appUrl, id, "json", theme);
	const svgTheme = theme === "dark" ? "dark" : null;
	return {
		next: `// app/components/badges.tsx (server component)
export async function Badges() {
  const res = await fetch("${html}", { next: { revalidate: 300 } });
  const html = res.ok ? await res.text() : "";
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

// Use it anywhere, e.g. in your footer: <Badges />`,
		astro: `---
// src/components/Badges.astro
const res = await fetch("${html}").catch(() => null);
const html = res?.ok ? await res.text() : "";
---
<Fragment set:html={html} />`,
		php: `<?php
// Put this where the badges should appear.
$ctx = stream_context_create(["http" => ["timeout" => 3]]);
$html = @file_get_contents("${html}", false, $ctx);
echo $html ?: "";
?>`,
		wordpress: `<?php
// functions.php (or a small plugin): adds the [badgewall] shortcode.
add_shortcode("badgewall", function () {
  $cached = get_transient("badgewall_${id}");
  if ($cached !== false) return $cached;
  $res = wp_remote_get("${html}", ["timeout" => 3]);
  $html = is_wp_error($res) ? "" : wp_remote_retrieve_body($res);
  set_transient("badgewall_${id}", $html, 5 * MINUTE_IN_SECONDS);
  return $html;
});
// Then put [badgewall] in a page, post or footer widget.`,
		node: `// Express example: fetch on the server, then output without escaping.
app.get("/", async (req, res) => {
  const badges = await fetch("${html}")
    .then((r) => (r.ok ? r.text() : ""))
    .catch(() => "");
  res.render("index", { badges }); // EJS: <%- badges %>
});`,
		python: `import urllib.request

def badgewall():
    try:
        with urllib.request.urlopen("${html}", timeout=3) as r:
            return r.read().decode()
    except Exception:
        return ""

# Jinja2 / Flask: {{ badgewall()|safe }}
# Django: {{ badges|safe }}  (pass badgewall() into the template)`,
		curl: `curl "${html}"`,
		htmlUrl: html,
		script: `<script src="${js}"></script>`,
		scriptTarget: `<div data-badgewall-target="${id}"></div>
<script src="${js}" defer></script>`,
		json: `const res = await fetch("${json}");
const wall = await res.json();
// res.headers.get("badgewall-signature") → "ed25519=…; kid=…"
for (const b of wall.badges) {
  console.log(b.name, b.href, b.image?.light ?? b.html);
}`,
		markdownUrl: embedUrl(appUrl, id, "md"),
		svg: `[![Featured on](${embedUrl(appUrl, id, "svg", svgTheme)})](${siteUrl || appUrl})`,
		svgUrl: embedUrl(appUrl, id, "svg", svgTheme),
	};
}
