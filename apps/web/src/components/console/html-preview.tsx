import { sanitizeHtml } from "@/lib/sanitize-html";
import { cn } from "@/lib/utils";

/** HTML 徽章的縮圖預覽：清理後顯示，不能點（避免在控制台裡誤點出去） */
export function HtmlPreview({ html, className }: { html: string; className?: string }) {
	return <div className={cn("pointer-events-none shrink-0 overflow-hidden", className)} aria-hidden dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}
