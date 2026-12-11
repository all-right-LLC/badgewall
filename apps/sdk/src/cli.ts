/**
 * 建置時抓取的 CLI（給沒有伺服器的靜態網站）：在建置時把牆的 HTML 寫進檔案，
 * 爬蟲不用執行 JavaScript 也看得到連結。新增徽章要重新建置才會出現（建議 CI 每天跑一次）。
 *
 *   npx badgewall fetch <id>                         印到標準輸出
 *   npx badgewall fetch <id> --out badges.html       寫進檔案
 *   npx badgewall fetch <id> --inject dist/index.html 取代 <!-- badgewall:start --> 和 <!-- badgewall:end --> 之間
 *
 * 失敗時結束碼是 1，而且不改動任何檔案（保留上一次的內容）。
 */
import { readFile, writeFile } from "node:fs/promises";
import { getWall, renderWall, type Theme } from "./index";

// 建置時由 tsup 填入 package.json 的版本；測試時沒有定義
declare const __VERSION__: string | undefined;
const VERSION = typeof __VERSION__ === "string" ? __VERSION__ : "dev";

const HELP = `Usage: badgewall fetch <wall-id> [options]

Fetch a Badgewall wall at build time and write its HTML, so crawlers see the links
without running JavaScript.

Options:
  --out <file>          Write the HTML to a file (default: print to stdout)
  --inject <file...>    Replace the content between
                        <!-- badgewall:start --> and <!-- badgewall:end -->
                        (or <!-- badgewall:start <wall-id> --> for a specific wall)
  --theme <auto|light|dark>
  --base-url <url>      Your self-hosted Badgewall (default: https://badgewall.dev)
  --public-key <key>    Verify the Ed25519 signature with this public key
  -v, --version
  -h, --help

On failure the exit code is 1 and no file is changed.`;

type Args = { id?: string; out?: string; inject: string[]; theme?: Theme; baseUrl?: string; publicKey?: string; help: boolean; version: boolean };

export function parseArgs(argv: string[]): Args {
	const args: Args = { inject: [], help: false, version: false };
	const rest = [...argv];
	if (rest[0] === "fetch") rest.shift();
	while (rest.length) {
		const a = rest.shift()!;
		const value = () => {
			const v = rest.shift();
			if (!v || v.startsWith("--")) throw new Error(`Missing value for ${a}`);
			return v;
		};
		if (a === "-h" || a === "--help") args.help = true;
		else if (a === "-v" || a === "--version") args.version = true;
		else if (a === "--out") args.out = value();
		else if (a === "--theme") {
			const t = value();
			if (!["auto", "light", "dark"].includes(t)) throw new Error(`Invalid --theme: ${t}`);
			args.theme = t as Theme;
		} else if (a === "--base-url") args.baseUrl = value();
		else if (a === "--public-key") args.publicKey = value();
		else if (a === "--inject") {
			args.inject.push(value());
			while (rest.length && !rest[0].startsWith("--")) args.inject.push(rest.shift()!);
		} else if (a.startsWith("-")) throw new Error(`Unknown option: ${a}`);
		else if (!args.id) args.id = a;
		else throw new Error(`Unexpected argument: ${a}`);
	}
	return args;
}

/** 取代標記之間的內容；標記可以不帶 ID（任何牆）或帶這面牆的 ID。回傳取代了幾處。 */
export function injectHtml(source: string, id: string, html: string): { output: string; count: number } {
	let count = 0;
	const re = /(<!--\s*badgewall:start(?:\s+([0-9a-zA-Z]+))?\s*-->)[\s\S]*?(<!--\s*badgewall:end\s*-->)/g;
	const output = source.replace(re, (all, start: string, markerId: string | undefined, end: string) => {
		if (markerId && markerId !== id) return all;
		count++;
		return `${start}\n${html}\n${end}`;
	});
	return { output, count };
}

type IO = { stdout: (s: string) => unknown; stderr: (s: string) => unknown };

export async function run(argv: string[], io: IO = { stdout: (s) => process.stdout.write(s), stderr: (s) => process.stderr.write(s) }) {
	let args: Args;
	try {
		args = parseArgs(argv);
	} catch (e) {
		io.stderr(`${(e as Error).message}\n\n${HELP}\n`);
		return 1;
	}
	if (args.version) {
		io.stdout(`${VERSION}\n`);
		return 0;
	}
	if (args.help || !args.id) {
		(args.help ? io.stdout : io.stderr)(`${HELP}\n`);
		return args.help ? 0 : 1;
	}
	let html: string;
	try {
		html = renderWall(await getWall(args.id, { theme: args.theme, baseUrl: args.baseUrl, publicKey: args.publicKey, cacheSeconds: 0 }), { theme: args.theme });
	} catch (e) {
		io.stderr(`badgewall: ${(e as Error).message}. No files were changed.\n`);
		return 1;
	}
	// 先全部讀好、檢查完再寫，避免寫到一半失敗
	const writes: [string, string][] = [];
	for (const file of args.inject) {
		const source = await readFile(file, "utf8");
		const { output, count } = injectHtml(source, args.id, html);
		if (!count) {
			io.stderr(`badgewall: no <!-- badgewall:start --> … <!-- badgewall:end --> markers in ${file}. No files were changed.\n`);
			return 1;
		}
		writes.push([file, output]);
	}
	if (args.out) writes.push([args.out, `${html}\n`]);
	for (const [file, content] of writes) await writeFile(file, content);
	if (!args.out && !args.inject.length) io.stdout(`${html}\n`);
	else io.stderr(`badgewall: updated ${writes.map(([f]) => f).join(", ")}\n`);
	return 0;
}
