import { site } from "@/config/site";
import en from "../../messages/en.json";

/** llms.txt：給 AI 讀的網站摘要（英文） */
export function llmsTxt(full: boolean) {
	const h = en.Home;
	const d = en.Docs;
	const lines = [
		"# Badgewall",
		"",
		`> ${en.Metadata.description}`,
		"",
		`Badgewall is free and open source (MIT), made by ${site.company}. Public site: ${site.url}. Source: ${site.github}.`,
		"",
		"## Pages",
		`- [Home](${site.url}/): what Badgewall is and how it works`,
		`- [Docs](${site.url}/docs): embedding, JSON signatures, README badges, shields-style badges, self-hosting`,
		`- [Privacy](${site.url}/privacy)`,
		`- [Terms](${site.url}/terms)`,
		"",
		"## Key facts",
		...Object.values(h.features).map((f) => `- ${f.title}: ${f.body}`),
	];
	if (full) {
		lines.push("", "## FAQ", ...Object.values(h.faq).flatMap((f) => [`### ${f.q}`, f.a, ""]));
		lines.push("## Docs", ...Object.values(d.sections).flatMap((s) => [`### ${s.title}`, s.body, ""]));
		lines.push("### Endpoints", ...Object.entries(d.endpoints).map(([k, v]) => `- ${k}: ${v}`));
	}
	return lines.join("\n") + "\n";
}
