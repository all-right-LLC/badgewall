"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { LanguagesIcon } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { localeNames, locales } from "@/i18n/routing";

/** 語言選單：每個語言是一個連結（搜尋引擎也看得到） */
export function LocaleSwitcher({ label }: { label: string }) {
	const locale = useLocale();
	const pathname = usePathname();
	const [open, setOpen] = useState(false);
	const ref = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
		document.addEventListener("click", close);
		return () => document.removeEventListener("click", close);
	}, []);
	return (
		<div ref={ref} className="relative">
			<button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1 rounded-full px-3 py-2 hover:text-ink">
				<LanguagesIcon className="size-4" />
				<span className="hidden md:inline">{localeNames[locale as keyof typeof localeNames]}</span>
			</button>
			{open && (
				<ul className="absolute right-0 mt-2 min-w-36 overflow-hidden rounded-2xl border border-line bg-surface p-1 shadow-lg">
					{locales.map((l) => (
						<li key={l}>
							<Link href={pathname} locale={l} className={`block rounded-xl px-3 py-2 text-sm hover:bg-paper ${l === locale ? "text-brand" : "text-sub"}`} onClick={() => setOpen(false)}>
								{localeNames[l]}
							</Link>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
