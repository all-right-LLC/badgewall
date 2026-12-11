import { cn } from "@/lib/utils";

/** 字標「Badgewall.」：句點用品牌紅 */
export function Wordmark({ className }: { className?: string }) {
	return (
		<span dir="ltr" lang="en" className={cn("font-black tracking-tight", className)}>
			Badgewall<span className="text-[#d9443b] dark:text-[#ff5a4e]">.</span>
		</span>
	);
}

/** 圖示「B.」：公司大寫字母家族（docs/design/icon-v1），深藍圓角方塊 */
export function Mark({ className }: { className?: string }) {
	return (
		<svg viewBox="0 0 512 512" className={className} aria-hidden>
			<rect width="512" height="512" rx="110" fill="#22305E" />
			<path d="M144 337V165H228 C314 165 314 247 228 247H144 M228 247 C324 247 324 337 228 337H144" fill="none" stroke="#F4F3EF" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
			<circle cx="378" cy="337" r="24" fill="#FF5A4E" />
		</svg>
	);
}
