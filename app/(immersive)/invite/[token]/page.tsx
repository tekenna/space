import type { Metadata } from "next";
import { WithParams } from "@/lib/params";
import { InviteView } from "./invite-view";

export const metadata: Metadata = { title: "You're invited" };

export function generateStaticParams() {
  return ["friday-film-club", "wrong-account", "expired", "full"].map((token) => ({ token }));
}

export default function Page({ params }: PageProps<"/invite/[token]">) {
  return <WithParams params={params} render={({ token }) => <InviteView token={token} />} />;
}
