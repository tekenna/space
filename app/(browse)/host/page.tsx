import type { Metadata } from "next";
import { HostView } from "./host-view";

export const metadata: Metadata = { title: "Host a screening" };

export default function Page() {
  return <HostView />;
}
