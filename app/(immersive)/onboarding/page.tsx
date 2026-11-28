import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingView } from "./onboarding-view";

export const metadata: Metadata = { title: "Your taste" };

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black" />}>
      <OnboardingView />
    </Suspense>
  );
}
