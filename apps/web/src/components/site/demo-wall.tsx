import { renderShield } from "@/lib/shield-svg";

/** 首屏的示範牆：虛構的目錄站徽章和 shields 徽章，兩列反向跑馬燈 */
const DIRECTORY = [
	{ top: "FEATURED ON", name: "Launchboard", color: "#d9443b" },
	{ top: "#1 PRODUCT OF THE DAY", name: "ShipDaily", color: "#22305e" },
	{ top: "LISTED ON", name: "ToolNest", color: "#2f855a" },
	{ top: "FEATURED ON", name: "MakerList", color: "#b7791f" },
	{ top: "TOP 5 THIS WEEK", name: "IndieHub", color: "#6b46c1" },
	{ top: "AS SEEN ON", name: "StackRadar", color: "#c05621" },
	{ top: "FEATURED ON", name: "AppParade", color: "#2b6cb0" },
	{ top: "VERIFIED ON", name: "DevFinds", color: "#1e2230" },
];

const SHIELDS = [
	{ label: "stars", message: "2.4k", color: "blue" },
	{ label: "build", message: "passing", color: "brightgreen" },
	{ label: "npm", message: "v1.8.0", color: "#cb3837" },
	{ label: "license", message: "MIT", color: "blue" },
	{ label: "downloads", message: "18k/month", color: "brightgreen" },
	{ label: "release", message: "v2.0.1", color: "#22305e" },
	{ label: "uptime", message: "99.98%", color: "brightgreen" },
	{ label: "docs", message: "latest", color: "orange" },
];

function DirectoryBadge({ top, name, color }: (typeof DIRECTORY)[number]) {
	return (
		<span className="flex h-[54px] w-[232px] shrink-0 items-center gap-3 rounded-xl border border-black/10 bg-white px-3 text-[#1e2230] shadow-[0_1px_0_rgb(0_0_0/0.04)]" dir="ltr" lang="en">
			<span className="flex size-9 shrink-0 items-center justify-center rounded-lg text-lg font-black text-white" style={{ background: color }}>
				{name[0]}
			</span>
			<span className="flex min-w-0 flex-col leading-tight">
				<span className="text-[9px] font-extrabold tracking-[0.08em] text-[#5c6274]">{top}</span>
				<span className="truncate text-lg font-black tracking-tight">{name}</span>
			</span>
		</span>
	);
}

export function DemoWall() {
	const shields = SHIELDS.map((s, i) => renderShield({ ...s, style: "for-the-badge", idPrefix: `d${i}` }));
	const row1 = [...DIRECTORY, ...DIRECTORY];
	const row2 = [...shields, ...shields];
	return (
		<div className="flex flex-col gap-4 [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]" aria-hidden>
			<div className="overflow-hidden">
				<div className="demo-marquee flex w-max gap-4">
					{row1.map((b, i) => (
						<DirectoryBadge key={i} {...b} />
					))}
				</div>
			</div>
			<div className="overflow-hidden">
				<div className="demo-marquee-reverse flex w-max items-center gap-4">
					{row2.map((s, i) => (
						// eslint-disable-next-line @next/next/no-img-element
						<img key={i} src={`data:image/svg+xml;utf8,${encodeURIComponent(s.svg)}`} width={s.width} height={s.height} alt="" className="shrink-0" />
					))}
				</div>
			</div>
		</div>
	);
}
