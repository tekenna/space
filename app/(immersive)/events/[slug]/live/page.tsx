import type { Metadata } from "next";
import { WithParams } from "@/lib/params";
import { BroadcastView } from "./broadcast-view";

export const metadata: Metadata = { title: "Live broadcast" };

export function generateStaticParams() {
  return [{ slug: "nosferatu-live-score" }, { slug: "midnight-horror-marathon" }, { slug: "noir-night-detour" }];
}

export default function Page({ params }: PageProps<"/events/[slug]/live">) {
  return <WithParams params={params} render={({ slug }) => <BroadcastView slug={slug} />} />;
}
