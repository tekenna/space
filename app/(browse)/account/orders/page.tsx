import type { Metadata } from "next";
import { OrdersView } from "./orders-view";

export const metadata: Metadata = { title: "Orders & receipts" };

export default function Page() {
  return <OrdersView />;
}
