import type { ShieldConfig } from "@/lib/model";
import { renderShield, type ShieldResult } from "@/lib/shield-svg";
import type { Env } from "../env";
import { resolveShield, SourceError } from "./sources";

/** 依設定產生 shields 徽章；使用者設的 label、顏色優先於來源的預設值 */
export async function shieldSvg(shield: ShieldConfig, env: Env, ctx?: ExecutionContext, idPrefix?: string): Promise<ShieldResult & { ttl: number; error: boolean }> {
	try {
		const data = await resolveShield(shield, env, ctx);
		const r = renderShield({
			label: shield.label ?? data.label,
			message: shield.source === "static" ? (shield.message ?? data.message) : data.message,
			color: shield.color ?? data.color,
			labelColor: shield.labelColor,
			style: shield.style,
			idPrefix,
		});
		return { ...r, ttl: data.ttl, error: false };
	} catch (e) {
		const message = e instanceof SourceError ? e.message : "unavailable";
		const r = renderShield({ label: shield.label ?? shield.source.split("-")[0], message, color: "lightgrey", labelColor: shield.labelColor, style: shield.style, idPrefix });
		return { ...r, ttl: 120, error: true };
	}
}
