import type { Metadata } from "next";
import { screeningParams, WithParams } from "@/lib/params";
import { EndedView } from "./ended-view";

export const metadata: Metadata = { title: "The End" };
export const generateStaticParams = screeningParams;

export default function Page({ params }: PageProps<"/screenings/[id]/ended">) {
  return <WithParams params={params} render={({ id }) => <EndedView id={id} />} />;
}
