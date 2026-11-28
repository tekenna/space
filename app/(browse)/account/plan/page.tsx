import type { Metadata } from "next";
import { PlanView } from "./plan-view";

export const metadata: Metadata = { title: "Plan & billing" };

export default function Page() {
  return <PlanView />;
}
