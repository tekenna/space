"use client";

import { Check, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { celebrate } from "@/components/viewer/admission";
import { PaymentPanel } from "@/components/viewer/payment";
import { useSubscribe } from "@/lib/api";
import { plans, screeningById } from "@/lib/data";
import { naira } from "@/lib/format";
import { useStore } from "@/lib/store";

export function PlanCheckout() {
  const router = useRouter();
  const back = useSearchParams().get("s");
  const email = useStore((s) => s.email);
  const subscribe = useSubscribe();
  const p = plans.premiere;

  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-0 md:p-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/stills/metropolis.jpg" alt="" className="fixed object-cover" style={{ inset: -40, width: "calc(100% + 80px)", height: "calc(100% + 80px)", filter: "blur(24px) brightness(.4)" }} />
      <motion.div className="relative flex w-full max-w-[960px] flex-col overflow-hidden md:flex-row md:rounded-[24px]" style={{ background: "var(--surface-200)", border: "1px solid var(--line)", boxShadow: "var(--shadow-modal)" }} initial={{ opacity: 0, y: 30, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}>
        <div className="flex flex-col gap-5 p-6 md:w-[380px] md:p-9" style={{ background: "linear-gradient(180deg,rgba(245,177,76,.12),#0a0a0a 60%)" }}>
          <span className="sp-overline">Your plan</span>
          <span className="sp-plan__name">Premiere</span>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-[14px] text-ink-muted">
            {["Every premium open screening", "4 private watch parties a month", "Voice & camera in private rooms"].map((x) => <li key={x} className="flex gap-2.5"><Check className="sp-icon" style={{ width: 16, height: 16, color: "var(--marquee)" }} />{x}</li>)}
          </ul>
          <div className="h-px bg-line" />
          <div className="flex flex-col gap-3 text-[14px]">
            <div className="flex justify-between text-ink-muted"><span>Premiere · monthly</span><span className="sp-mono">{naira(p.price)}</span></div>
            <div className="flex justify-between text-ink-muted"><span>VAT (included)</span><span className="sp-mono">—</span></div>
            <div className="flex items-baseline justify-between border-t border-dashed border-[#4a4a4a] pt-3"><b>Today</b><b className="text-[28px]">{naira(p.price)}</b></div>
          </div>
          <span className="mt-auto text-[12px] leading-[18px] text-ink-faint">Renews monthly until you cancel. Cancelling keeps Premiere until the end of the period you paid for.</span>
        </div>
        <PaymentPanel
          title="Upgrade to Premiere"
          total={p.price}
          defaultEmail={email}
          cta="Pay"
          note="Your plan starts once Paystack confirms the payment."
          onClose={<Link href="/plans" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label="Close"><X className="sp-icon" /></Link>}
          onPay={async (_m, _e, card) => {
            if ((card ?? "").replace(/\D/g, "").endsWith("0002")) {
              await new Promise((r) => setTimeout(r, 900));
              return { ok: false, code: "declined", message: "Your bank declined the card. You weren't charged." };
            }
            await subscribe.mutateAsync();
            celebrate();
            const sc = back ? screeningById(back) : undefined;
            router.push(sc ? `/screenings/${sc.id}` : "/account");
            return { ok: true };
          }}
        />
      </motion.div>
    </main>
  );
}
