import { Fragment } from "react";

/** 法律頁用的極簡 Markdown：## 標題、- 清單、**粗體**、段落 */
function inline(text: string) {
	return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>));
}

export function Markdown({ source }: { source: string }) {
	const blocks = source.split(/\n{2,}/);
	return (
		<div className="flex flex-col gap-4 leading-relaxed text-sub">
			{blocks.map((b, i) => {
				if (b.startsWith("## ")) return <h2 key={i} className="mt-6 text-2xl font-black tracking-tight text-brand">{b.slice(3)}</h2>;
				if (b.startsWith("- "))
					return (
						<ul key={i} className="flex list-disc flex-col gap-2 pl-5">
							{b.split("\n").map((li, j) => (
								<li key={j}>{inline(li.replace(/^- /, ""))}</li>
							))}
						</ul>
					);
				return <p key={i}>{inline(b)}</p>;
			})}
		</div>
	);
}
