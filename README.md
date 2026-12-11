# Badgewall

**One embed for every directory badge.** Free and open source.

Directories and launch sites ask you to put their “Featured on” badge on your homepage. Badgewall keeps them all on one wall: add or remove badges from a dashboard, embed the wall once, and your site stays up to date.

- **Server-rendered HTML** — plain `<a>` and `<img>`, so directory crawlers that verify your backlink can see it.
- **Signed JSON** — render it yourself; Ed25519 signatures stop a compromised server from injecting links.
- **Shields-style badges** — GitHub stars, releases, Actions status, npm version and downloads, custom JSON endpoints, or static badges.
- **README ready** — Markdown with one link per badge, or a composite SVG that works on GitHub.
- **Health checks** — every badge is checked daily for broken links and images.
- **Light and dark** — `<picture>` dark variants; row, grid and marquee layouts.
- **No tracking** — embeds contain no scripts, cookies or analytics.

Use it for free at **[badgewall.dev](https://badgewall.dev)**, or host your own.

## Embed

```html
<!-- Recommended: fetch on your server and insert the HTML -->
https://badgewall.dev/w/{id}.html

<!-- Or a script tag (some crawlers don't run JavaScript) -->
<script src="https://badgewall.dev/w/{id}.js"></script>
```

| Endpoint | Returns |
| --- | --- |
| `GET /w/{id}.html` | HTML fragment (add `?theme=auto\|light\|dark` to any wall URL to override the color scheme, e.g. for a dark footer) |
| `GET /w/{id}.json` | JSON, signed in the `Badgewall-Signature` header |
| `GET /w/{id}.js` | Script that inserts the HTML |
| `GET /w/{id}.md` | Markdown for READMEs |
| `GET /w/{id}.svg` | Composite SVG (`?width=`, `?height=`, `?theme=dark`) |
| `GET /badge/{label}-{message}-{color}.svg` | Static shields badge |
| `GET /badge/github/stars/{owner}/{repo}.svg` | GitHub stars (also `forks`, `release`, `license`, `actions/{owner}/{repo}/{workflow}`) |
| `GET /badge/npm/v/{package}.svg` | npm version (also `dw`, `dm`, `dy` downloads) |
| `GET /api/public-key` | Ed25519 public key |

### npm package

```bash
npm install badgewall
```

`getWallHtml(id, { publicKey })` fetches, verifies and renders on your server, with components for React/Next.js (`badgewall/react`), Vue/Nuxt (`badgewall/vue`), Astro (`badgewall/astro`) and SvelteKit (`badgewall/svelte`), plus a build-time CLI for static sites (`npx badgewall fetch <id> --inject public/index.html`). See [apps/sdk](apps/sdk).

Full docs: [badgewall.dev/docs](https://badgewall.dev/docs).

## Self-host

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/all-right-LLC/badgewall/tree/main/apps/web)

Badgewall is one Cloudflare Worker (Next.js + OpenNext) with a D1 database.

```bash
git clone https://github.com/all-right-LLC/badgewall
cd badgewall/apps/web
pnpm install
pnpm exec wrangler d1 create badgewall      # put the id into wrangler.jsonc
pnpm exec wrangler secret put BETTER_AUTH_SECRET
node scripts/generate-signing-key.mjs        # optional
pnpm exec wrangler secret put SIGNING_KEY    # optional
pnpm run deploy
```

Set `APP_URL` and `ADMIN_EMAIL` in `wrangler.jsonc`. Everything else — registration, allowed emails, limits, “Powered by”, stats and health checks — is changed by the admin under **Site settings** in the dashboard and stored in D1, no redeploy needed. Registration is closed by default, so only the admin can sign in. Without an email binding, sign-in codes are printed to the Worker logs (`wrangler tail`).

### Local development

```bash
cd apps/web
cp .dev.vars.example .dev.vars   # fill in ADMIN_EMAIL and BETTER_AUTH_SECRET
pnpm run db:migrate
pnpm dev
```

`pnpm test` runs the unit tests, `pnpm run preview` runs the production Worker locally.

## License

MIT © [All Right LLC](https://allright.dev)
