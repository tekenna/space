import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInView } from "./sign-in-view";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black" />}>
      <SignInView />
    </Suspense>
  );
}
