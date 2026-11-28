import type { Metadata } from "next";
import { StatesView } from "./states-view";

export const metadata: Metadata = { title: "Admission, payment & player states" };

export default function Page() {
  return <StatesView />;
}
