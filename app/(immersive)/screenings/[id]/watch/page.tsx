import type { Metadata } from "next";
import { screeningParams, WithParams } from "@/lib/params";
import { WatchView } from "./watch-view";

export const metadata: Metadata = { title: "Now showing" };
export const generateStaticParams = screeningParams;

export default function Page({ params }: PageProps<"/screenings/[id]/watch">) {
  return <WithParams params={params} render={({ id }) => <WatchView id={id} />} />;
}
