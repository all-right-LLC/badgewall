import { redirect } from "next/navigation";
import { getSession, isAdminEmail } from "@/server/auth";
import { getEnv } from "@/server/env";
import { listWalls } from "@/server/walls";
import { AppSidebar } from "@/components/console/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

/** 登入後的控制台：dashboard-01 的版面（inset 側欄＋頂列） */
export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
	const session = await getSession();
	if (!session) redirect("/app/sign-in");
	if ((session.user as { banned?: boolean }).banned) redirect("/app/sign-in?error=ACCOUNT_SUSPENDED");
	const walls = await listWalls(getEnv().DB, session.user.id);
	return (
		<SidebarProvider style={{ "--sidebar-width": "calc(var(--spacing) * 72)", "--header-height": "calc(var(--spacing) * 12)" } as React.CSSProperties}>
			<AppSidebar variant="inset" user={{ name: session.user.name, email: session.user.email, image: session.user.image ?? null }} walls={walls.map((w) => ({ id: w.id, name: w.name, broken: w.brokenCount }))} isAdmin={isAdminEmail(session.user.email)} />
			<SidebarInset>{children}</SidebarInset>
		</SidebarProvider>
	);
}
