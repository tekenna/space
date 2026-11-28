import type { Metadata } from "next";
import { screeningParams, WithParams } from "@/lib/params";
import { CheckoutView } from "./checkout-view";

export const metadata: Metadata = { title: "Checkout" };
export const generateStaticParams = screeningParams;

export default function Page({ params }: PageProps<"/screenings/[id]/checkout">) {
  return <WithParams params={params} render={({ id }) => <CheckoutView id={id} />} />;
}
