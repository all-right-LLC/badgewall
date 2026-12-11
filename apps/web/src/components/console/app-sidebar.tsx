"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { BookOpenIcon, CirclePlusIcon, EllipsisVerticalIcon, HouseIcon, LanguagesIcon, LayoutDashboardIcon, LayoutGridIcon, LogOutIcon, MonitorIcon, MoonIcon, Settings2Icon, ShieldCheckIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuBadge,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { Mark, Wordmark } from "@/components/logo";
import { authClient } from "@/lib/client/auth-client";
import { localeNames, locales, type Locale } from "@/i18n/routing";
import { NewWallDialog } from "./new-wall-dialog";

type Props = React.ComponentProps<typeof Sidebar> & {
	user: { name: string; email: string; image: string | null };
	walls: { id: string; name: string; broken: number }[];
	isAdmin: boolean;
};

export function AppSidebar({ user, walls, isAdmin, ...props }: Props) {
	const t = useTranslations("App.nav");
	const pathname = usePathname();
	return (
		<Sidebar collapsible="offcanvas" {...props}>
			<SidebarHeader>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton asChild className="data-[slot=sidebar-menu-button]:p-1.5!">
							<Link href="/app">
								<Mark className="size-6!" />
								<Wordmark className="text-base" />
							</Link>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>
			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupContent className="flex flex-col gap-2">
						<SidebarMenu>
							<SidebarMenuItem>
								<NewWallDialog>
									<SidebarMenuButton tooltip={t("newWall")} className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground">
										<CirclePlusIcon />
										<span>{t("newWall")}</span>
									</SidebarMenuButton>
								</NewWallDialog>
							</SidebarMenuItem>
						</SidebarMenu>
						<SidebarMenu>
							<SidebarMenuItem>
								<SidebarMenuButton asChild tooltip={t("overview")} isActive={pathname === "/app"}>
									<Link href="/app">
										<LayoutDashboardIcon />
										<span>{t("overview")}</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
				<SidebarGroup className="group-data-[collapsible=icon]:hidden">
					<SidebarGroupLabel>{t("walls")}</SidebarGroupLabel>
					<SidebarMenu>
						{walls.length === 0 && <p className="px-2 text-xs text-muted-foreground">{t("noWalls")}</p>}
						{walls.map((w) => (
							<SidebarMenuItem key={w.id}>
								<SidebarMenuButton asChild isActive={pathname.startsWith(`/app/walls/${w.id}`)}>
									<Link href={`/app/walls/${w.id}`}>
										<LayoutGridIcon />
										<span>{w.name}</span>
									</Link>
								</SidebarMenuButton>
								{w.broken > 0 && <SidebarMenuBadge className="text-destructive">{w.broken}</SidebarMenuBadge>}
							</SidebarMenuItem>
						))}
					</SidebarMenu>
				</SidebarGroup>
				<SidebarGroup className="mt-auto">
					<SidebarGroupContent>
						<SidebarMenu>
							{isAdmin && (
								<SidebarMenuItem>
									<SidebarMenuButton asChild isActive={pathname === "/app/admin"}>
										<Link href="/app/admin">
											<ShieldCheckIcon />
											<span>{t("admin")}</span>
										</Link>
									</SidebarMenuButton>
								</SidebarMenuItem>
							)}
							<SidebarMenuItem>
								<SidebarMenuButton asChild isActive={pathname === "/app/settings"}>
									<Link href="/app/settings">
										<Settings2Icon />
										<span>{t("settings")}</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton asChild>
									<a href="/docs" target="_blank" rel="noopener">
										<BookOpenIcon />
										<span>{t("docs")}</span>
									</a>
								</SidebarMenuButton>
							</SidebarMenuItem>
							<SidebarMenuItem>
								<SidebarMenuButton asChild>
									<Link href="/">
										<HouseIcon />
										<span>{t("home")}</span>
									</Link>
								</SidebarMenuButton>
							</SidebarMenuItem>
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>
			<SidebarFooter>
				<NavUser user={user} />
			</SidebarFooter>
		</Sidebar>
	);
}

function initials(name: string) {
	return name.trim().slice(0, 2).toUpperCase() || "BW";
}

function NavUser({ user }: { user: Props["user"] }) {
	const { isMobile } = useSidebar();
	const t = useTranslations("App.nav");
	const router = useRouter();
	const { theme, setTheme } = useTheme();
	const locale = useLocale() as Locale;

	function setLocale(next: string) {
		document.cookie = `NEXT_LOCALE=${next}; path=/; max-age=31536000; samesite=lax`;
		router.refresh();
	}

	const avatar = (
		<Avatar className="h-8 w-8 rounded-lg">
			{user.image && <AvatarImage src={user.image} alt={user.name} />}
			<AvatarFallback className="rounded-lg">{initials(user.name)}</AvatarFallback>
		</Avatar>
	);
	const label = (
		<div className="grid flex-1 text-left text-sm leading-tight">
			<span className="truncate font-medium">{user.name}</span>
			<span className="truncate text-xs text-muted-foreground">{user.email}</span>
		</div>
	);
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
							{avatar}
							{label}
							<EllipsisVerticalIcon className="ml-auto size-4" />
						</SidebarMenuButton>
					</DropdownMenuTrigger>
					<DropdownMenuContent className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg" side={isMobile ? "bottom" : "right"} align="end" sideOffset={4}>
						<DropdownMenuLabel className="p-0 font-normal">
							<div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
								{avatar}
								{label}
							</div>
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<DropdownMenuGroup>
							<DropdownMenuItem asChild>
								<Link href="/app/settings">
									<Settings2Icon />
									{t("account")}
								</Link>
							</DropdownMenuItem>
							<DropdownMenuSub>
								<DropdownMenuSubTrigger>
									{theme === "dark" ? <MoonIcon /> : theme === "light" ? <SunIcon /> : <MonitorIcon />}
									{t("theme")}
								</DropdownMenuSubTrigger>
								<DropdownMenuSubContent>
									<DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
										<DropdownMenuRadioItem value="system">{t("themeSystem")}</DropdownMenuRadioItem>
										<DropdownMenuRadioItem value="light">{t("themeLight")}</DropdownMenuRadioItem>
										<DropdownMenuRadioItem value="dark">{t("themeDark")}</DropdownMenuRadioItem>
									</DropdownMenuRadioGroup>
								</DropdownMenuSubContent>
							</DropdownMenuSub>
							<DropdownMenuSub>
								<DropdownMenuSubTrigger>
									<LanguagesIcon />
									{localeNames[locale]}
								</DropdownMenuSubTrigger>
								<DropdownMenuSubContent>
									<DropdownMenuRadioGroup value={locale} onValueChange={setLocale}>
										{locales.map((l) => (
											<DropdownMenuRadioItem key={l} value={l}>
												{localeNames[l]}
											</DropdownMenuRadioItem>
										))}
									</DropdownMenuRadioGroup>
								</DropdownMenuSubContent>
							</DropdownMenuSub>
						</DropdownMenuGroup>
						<DropdownMenuSeparator />
						<DropdownMenuItem
							onClick={async () => {
								await authClient.signOut();
								router.replace("/app/sign-in");
								router.refresh();
							}}
						>
							<LogOutIcon />
							{t("signOut")}
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
