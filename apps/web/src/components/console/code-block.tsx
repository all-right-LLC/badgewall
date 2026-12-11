"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

/** 可複製的程式碼區塊 */
export function CodeBlock({ code, label }: { code: string; label: string }) {
	const [copied, setCopied] = useState(false);
	return (
		<div className="relative">
			<pre className="max-h-72 overflow-auto rounded-lg border bg-muted/50 p-3 pr-12 font-mono text-xs leading-relaxed whitespace-pre" dir="ltr">
				<code>{code}</code>
			</pre>
			<Button
				variant="ghost"
				size="icon"
				className="absolute top-1.5 right-1.5 size-8"
				onClick={() => {
					navigator.clipboard.writeText(code);
					setCopied(true);
					setTimeout(() => setCopied(false), 1500);
				}}
			>
				{copied ? <CheckIcon /> : <CopyIcon />}
				<span className="sr-only">{label}</span>
			</Button>
		</div>
	);
}
