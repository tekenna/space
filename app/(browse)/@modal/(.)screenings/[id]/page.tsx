import { Suspense } from "react";
import { screenings } from "@/lib/data";
import { ScreeningModal } from "./screening-modal";

export function generateStaticParams() {
  return screenings.map((s) => ({ id: s.id }));
}

export default function Page({ params }: PageProps<"/screenings/[id]">) {
  return <Suspense fallback={null}>{params.then(({ id }) => <ScreeningModal id={id} />)}</Suspense>;
}
