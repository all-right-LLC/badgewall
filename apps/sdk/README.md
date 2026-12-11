# badgewall

Server-side embed for [Badgewall](https://badgewall.dev) walls. Fetches your wall, verifies its Ed25519 signature, and returns the same HTML as `https://badgewall.dev/w/{id}.html` — so directory crawlers see your links in the page source.

- Works in Node 20+, Bun, Deno, Cloudflare Workers and other edge runtimes
- Keeps the last good copy in memory; if Badgewall is unreachable your page still renders
- Components for React/Next.js, Vue/Nuxt, Astro and Svelte/SvelteKit
- A build-time CLI for static sites

```bash
npm install badgewall
```

Your wall ID is shown in the dashboard. Self-hosting? Pass `baseUrl`.

## Pin the public key (recommended)

Get it once from `https://badgewall.dev/api/public-key` and keep it in your config. When `publicKey` is set, data that fails verification is never used.

```js
const options = { publicKey: "6WSo/bFd…" };
```

## Any JavaScript server

```js
import { getWallHtml } from "badgewall";

const html = await getWallHtml("YOUR_WALL_ID", { theme: "dark" });
// Insert `html` (unescaped) where the badges should appear. Returns "" on failure.
```

Need more control? `getWall(id, options)` returns the data and throws a `BadgewallError` (`code`: `NOT_FOUND`, `HTTP`, `SIGNATURE`, `INVALID`, `NETWORK`); `renderWall(data)` turns it into HTML.

## React / Next.js (server component)

```tsx
import { Badgewall } from "badgewall/react";

export default function Footer() {
  return <Badgewall id="YOUR_WALL_ID" theme="dark" fetchOptions={{ next: { revalidate: 300 } }} />;
}
```

## Vue / Nuxt

```vue
<script setup>
import { Badgewall } from "badgewall/vue";
</script>

<template>
  <Badgewall id="YOUR_WALL_ID" theme="dark" />
</template>
```

The component uses an async `setup`, so it renders on the server. Nuxt pages already wrap it in `<Suspense>`; in plain Vue SSR, wrap it yourself.

## Astro

```astro
---
import Badgewall from "badgewall/astro";
---
<Badgewall id="YOUR_WALL_ID" theme="dark" />
```

With static output the badges are fetched at build time — rebuild to pick up changes (see the CLI below for scheduling tips).

## Svelte / SvelteKit

```js
// src/routes/+layout.server.js
import { getWallHtml } from "badgewall";

export const load = async () => ({ badges: await getWallHtml("YOUR_WALL_ID") });
```

```svelte
<!-- src/routes/+layout.svelte -->
<script>
  import Badgewall from "badgewall/svelte";
  export let data;
</script>

<slot />
<Badgewall html={data.badges} />
```

## Static sites: build-time CLI

For Hugo, Jekyll, Eleventy, GitHub Pages and other sites without a server. Add markers to your template:

```html
<footer>
  <!-- badgewall:start -->
  <!-- badgewall:end -->
</footer>
```

Then run after your build:

```bash
npx badgewall fetch YOUR_WALL_ID --inject public/index.html --public-key "6WSo/bFd…"
```

Other options: `--out badges.html` writes a fragment, `--theme auto|light|dark`, `--base-url` for self-hosted instances. Use `<!-- badgewall:start YOUR_WALL_ID -->` when a page has more than one wall. If anything fails the exit code is 1 and no file is changed.

New badges appear after the next build, so schedule one — for example a daily GitHub Actions workflow:

```yaml
on:
  schedule: [{ cron: "0 3 * * *" }]
  workflow_dispatch:
```

## Options

| Option | Default | |
| --- | --- | --- |
| `baseUrl` | `https://badgewall.dev` | Your self-hosted Badgewall |
| `theme` | wall setting | `auto`, `light` or `dark` |
| `publicKey` | — | Verify every response with this Ed25519 key |
| `cacheSeconds` | `300` | In-memory cache |
| `timeoutMs` | `5000` | Request timeout |
| `fetchOptions` | — | Extra `fetch` options (e.g. Next.js `next.revalidate`) |

## License

MIT © [All Right LLC](https://allright.dev)
