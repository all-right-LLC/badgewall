import { notFound } from "next/navigation";
import { getSession, requireSession } from "@/server/auth";
import { config, getEnv } from "@/server/env";
import { getSiteSettings } from "@/server/site-settings";
import { getWall, listBadges, wallDailyRequests } from "@/server/walls";
import { WallEditor } from "@/components/console/wall-editor";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
	const session = await getSession();
	const wall = session ? await getWall(getEnv().DB, (await params).id, session.user.id) : null;
	return { title: wall?.name ?? "Wall" };
}

export default async function WallPage({ params }: { params: Promise<{ id: string }> }) {
	const session = await requireSession();
	const env = getEnv();
	const cfg = config(env);
	const site = await getSiteSettings(env);
	const wall = await getWall(env.DB, (await params).id, session.user.id);
	if (!wall) notFound();
	const [badges, series] = await Promise.all([listBadges(env.DB, wall.id), wallDailyRequests(env.DB, wall.id, 90)]);
	return (
		<WallEditor
			wall={wall}
			badges={badges}
			series={series}
			appUrl={cfg.appUrl}
			maxBadges={site.maxBadges}
			poweredByForced={site.poweredByLocked}
			signed={Boolean(env.SIGNING_KEY)}
		/>
	);
}
