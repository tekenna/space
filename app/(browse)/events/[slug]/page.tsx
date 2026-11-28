import type { Metadata } from "next";
import { WithParams } from "@/lib/params";
import { EventView } from "./event-view";

export const metadata: Metadata = { title: "Live event" };

export function generateStaticParams() {
  return [{ slug: "nosferatu-live-score" }, { slug: "midnight-horror-marathon" }, { slug: "noir-night-detour" }];
}

export default function Page({ params }: PageProps<"/events/[slug]">) {
  return <WithParams params={params} render={({ slug }) => <EventView slug={slug} />} />;
}
