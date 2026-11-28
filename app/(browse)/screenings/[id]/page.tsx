import type { Metadata } from "next";
import { Suspense } from "react";
import { films, screeningById, screenings } from "@/lib/data";
import { ScreeningPage } from "./screening-page";
import { DetailSkeleton } from "@/components/viewer/skeletons";

export function generateStaticParams() {
  return screenings.map((s) => ({ id: s.id }));
}

export async function generateMetadata({ params }: PageProps<"/screenings/[id]">): Promise<Metadata> {
  const sc = screeningById((await params).id);
  return { title: sc ? films[sc.filmId].title : "Screening" };
}

export default function Page({ params }: PageProps<"/screenings/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      {params.then(({ id }) => (
        <ScreeningPage id={id} />
      ))}
    </Suspense>
  );
}
