"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";

/** 落地頁的程式碼分頁（深色區塊） */
export function CodeTabs({ tabs }: { tabs: { key: string; label: string; code: string }[] }) {
	const [active, setActive] = useState(tabs[0].key);
	const [copied, setCopied] = useState(false);
	const tab = tabs.find((t) => t.key === active) ?? tabs[0];
	return (
		<div className="overflow-hidden rounded-3xl bg-code text-on-code shadow-[0_30px_80px_-30px_rgb(20_24_40/0.45)] ring-1 ring-white/10">
			<div className="flex items-center gap-1 border-b border-white/10 px-3 pt-3" role="tablist">
				{tabs.map((t) => (
					<button
						key={t.key}
						role="tab"
						aria-selected={t.key === active}
						onClick={() => setActive(t.key)}
						className={`rounded-t-xl px-4 py-2 text-sm font-bold transition-colors ${t.key === active ? "bg-white/10 text-white" : "text-white/55 hover:text-white"}`}
					>
						{t.label}
					</button>
				))}
				<button
					type="button"
					aria-label="Copy"
					onClick={() => {
						navigator.clipboard.writeText(tab.code);
						setCopied(true);
						setTimeout(() => setCopied(false), 1500);
					}}
					className="ml-auto mb-2 rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
				>
					{copied ? <CheckIcon className="size-4" /> : <CopyIcon className="size-4" />}
				</button>
			</div>
			<pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed" dir="ltr">
				<code>{tab.code}</code>
			</pre>
		</div>
	);
}
