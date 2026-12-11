import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getSession, authMethods } from "@/server/auth";
import { config, getEnv } from "@/server/env";
import { SignInForm } from "@/components/console/sign-in-form";
import { Wordmark } from "@/components/logo";

export async function generateMetadata() {
	const t = await getTranslations("Auth");
	return { title: t("title") };
}

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
	if (await getSession()) redirect("/app");
	const env = getEnv();
	const cfg = config(env);
	const { error } = await searchParams;
	return (
		<div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
			<div className="flex w-full max-w-sm flex-col gap-6">
				<Link href="/" className="self-center text-2xl">
					<Wordmark />
				</Link>
				<SignInForm methods={authMethods(env)} devHint={cfg.dev && !env.EMAIL} initialError={error ?? null} turnstileSiteKey={cfg.turnstileSiteKey} />
			</div>
		</div>
	);
}
