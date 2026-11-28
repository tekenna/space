import { Suspense } from "react";
import { screenings } from "./data";

/** generateStaticParams for every /screenings/[id]/* route */
export const screeningParams = () => screenings.map((s) => ({ id: s.id }));

/**
 * Resolve route params inside a Suspense boundary (required by Cache
 * Components for instant navigations) and render a client view with them.
 */
export function WithParams<P extends Record<string, string>>({ params, render, fallback = null }: { params: Promise<P>; render: (p: P) => React.ReactNode; fallback?: React.ReactNode }) {
  return <Suspense fallback={fallback}>{params.then(render)}</Suspense>;
}
