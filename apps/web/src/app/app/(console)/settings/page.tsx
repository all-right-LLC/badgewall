import { getTranslations } from "next-intl/server";
import { authMethods, requireSession } from "@/server/auth";
import { getEnv } from "@/server/env";
import { SignInMethods } from "@/components/console/sign-in-methods";
import { SiteHeader } from "@/components/console/site-header";
import { AccountForm } from "@/components/console/account-form";

export async function generateMetadata() {
	const t = await getTranslations("App.account");
	return { title: t("title") };
}

export default async function SettingsPage() {
	const session = await requireSession();
	const t = await getTranslations("App.account");
	return (
		<>
			<SiteHeader title={t("title")} />
			<div className="flex max-w-3xl flex-col gap-4 p-4 lg:p-6">
				<SignInMethods email={session.user.email} githubEnabled={authMethods(getEnv()).github} />
				<AccountForm name={session.user.name} email={session.user.email} />
			</div>
		</>
	);
}
