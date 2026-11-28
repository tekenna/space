import type { Metadata } from "next";
import { Suspense } from "react";
import { PlanCheckout } from "./plan-checkout";

export const metadata: Metadata = { title: "Upgrade to Premiere" };

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black" />}>
      <PlanCheckout />
    </Suspense>
  );
}
