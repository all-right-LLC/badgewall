// CLI 檔加上 shebang，npx badgewall 才能直接執行
import { readFile, writeFile, chmod } from "node:fs/promises";

const file = new URL("../dist/cli.js", import.meta.url);
const src = await readFile(file, "utf8");
if (!src.startsWith("#!")) await writeFile(file, `#!/usr/bin/env node\n${src}`);
await chmod(file, 0o755);
