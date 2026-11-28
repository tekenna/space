import type { Metadata } from "next";
import { MyListView } from "./my-list-view";

export const metadata: Metadata = { title: "My list" };

export default function Page() {
  return <MyListView />;
}
