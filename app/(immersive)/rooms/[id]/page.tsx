import type { Metadata } from "next";
import { WithParams } from "@/lib/params";
import { RoomView } from "./room-view";

export const metadata: Metadata = { title: "Private room" };

export function generateStaticParams() {
  return [{ id: "charade-party" }, { id: "notld-private" }];
}

export default function Page({ params }: PageProps<"/rooms/[id]">) {
  return <WithParams params={params} render={({ id }) => <RoomView id={id} />} />;
}
