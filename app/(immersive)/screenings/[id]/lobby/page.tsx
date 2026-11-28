import type { Metadata } from "next";
import { screeningParams, WithParams } from "@/lib/params";
import { LobbyView } from "./lobby-view";

export const metadata: Metadata = { title: "Lobby" };
export const generateStaticParams = screeningParams;

export default function Page({ params }: PageProps<"/screenings/[id]/lobby">) {
  return <WithParams params={params} render={({ id }) => <LobbyView id={id} />} />;
}
