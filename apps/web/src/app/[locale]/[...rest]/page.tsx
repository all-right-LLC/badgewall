import { notFound } from "next/navigation";

// 找不到的網址交給 [locale]/not-found（有網站外框和語言）
export default function CatchAll() {
	notFound();
}
