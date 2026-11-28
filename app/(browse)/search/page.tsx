import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/viewer/skeletons";
import { SearchView } from "./search-view";

export const metadata: Metadata = { title: "Search" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SearchView />
    </Suspense>
  );
}
