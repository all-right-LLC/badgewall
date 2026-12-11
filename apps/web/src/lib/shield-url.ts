import type { ShieldConfig } from "./model";

/** shields 設定對應的公開 /badge 網址（預覽和文件用；不需要帳號） */
export function publicShieldPath(s: ShieldConfig) {
	const esc = (v: string) => encodeURIComponent(v.replace(/-/g, "--").replace(/_/g, "__").replace(/ /g, "_"));
	const p = s.params;
	let path: string | null = null;
	switch (s.source) {
		case "static":
			path = s.label ? `${esc(s.label)}-${esc(s.message ?? "")}-${esc(s.color ?? "blue")}` : `${esc(s.message ?? "")}-${esc(s.color ?? "blue")}`;
			break;
		case "github-stars":
			path = p.repo ? `github/stars/${p.repo}` : null;
			break;
		case "github-forks":
			path = p.repo ? `github/forks/${p.repo}` : null;
			break;
		case "github-release":
			path = p.repo ? `github/release/${p.repo}` : null;
			break;
		case "github-license":
			path = p.repo ? `github/license/${p.repo}` : null;
			break;
		case "github-actions":
			path = p.repo && p.workflow ? `github/actions/${p.repo}/${p.workflow}` : null;
			break;
		case "npm-version":
			path = p.package ? `npm/v/${p.package}` : null;
			break;
		case "npm-downloads":
			path = p.package ? `npm/${{ week: "dw", month: "dm", year: "dy" }[p.period ?? "month"]}/${p.package}` : null;
			break;
		case "endpoint":
			path = "endpoint";
			break;
	}
	if (!path) return null;
	const q = new URLSearchParams();
	if (s.style && s.style !== "flat") q.set("style", s.style);
	if (s.source !== "static") {
		if (s.label) q.set("label", s.label);
		if (s.color) q.set("color", s.color);
	}
	if (s.labelColor) q.set("labelColor", s.labelColor);
	if (s.source === "github-actions" && p.branch) q.set("branch", p.branch);
	if (s.source === "endpoint") q.set("url", p.url ?? "");
	const qs = q.toString();
	return `/badge/${path}.svg${qs ? `?${qs}` : ""}`;
}
