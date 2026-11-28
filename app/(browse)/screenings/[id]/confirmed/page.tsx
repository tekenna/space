import type { Metadata } from "next";
import { screeningParams, WithParams } from "@/lib/params";
import { ConfirmedView } from "./confirmed-view";

export const metadata: Metadata = { title: "You're in" };
export const generateStaticParams = screeningParams;

export default function Page({ params }: PageProps<"/screenings/[id]/confirmed">) {
  return <WithParams params={params} render={({ id }) => <ConfirmedView id={id} />} />;
}
