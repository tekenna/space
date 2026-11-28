import type { Metadata } from "next";
import { WithParams } from "@/lib/params";
import { HostView } from "../host-view";

export const metadata: Metadata = { title: "Manage screening" };

export function generateStaticParams() {
  return [{ id: "notld-private" }];
}

export default function Page({ params }: PageProps<"/host/[id]">) {
  return <WithParams params={params} render={({ id }) => <HostView editId={id} />} />;
}
