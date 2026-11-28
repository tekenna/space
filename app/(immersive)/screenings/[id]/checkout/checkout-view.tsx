"use client";

import { X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { notFound, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/primitives";
import { celebrate } from "@/components/viewer/admission";
import { PaymentPanel } from "@/components/viewer/payment";
import { AdmissionCard, stateIcons } from "@/components/viewer/states";
import { PaymentError, useCheckout } from "@/lib/api";
import { nowSnapshot, useNow } from "@/lib/clock";
import { films, LOBBY_MS, screeningById } from "@/lib/data";
import { fmtTime, naira, relativeDay } from "@/lib/format";
import { useStore } from "@/lib/store";

const HOLD_MS = 10 * 60_000; // claims of a freed waitlist seat use the same 10-minute window

export function CheckoutView({ id }: { id: string }) {
  const sc = screeningById(id);
  if (!sc) notFound();
  const film = films[sc.filmId];
  const router = useRouter();
  const now = useNow();
  const email = useStore((s) => s.email);
  const signedIn = useStore((s) => s.signedIn);
  const existing = useStore((s) => s.tickets.find((t) => t.screeningId === id));
  const checkout = useCheckout();
  const q = useSearchParams();
  const claim = q.get("claim") === "1"; // a waitlist seat opened for this viewer
  const single = q.get("single") === "1"; // one paid ticket after the free-plan limit
  // Seat hold starts when the page opens (server-owned in production)
  const [heldAt] = useState<number | null>(() => nowSnapshot());
  useEffect(() => {
    if (!signedIn) router.replace(`/sign-in?next=/screenings/${id}/checkout&s=${id}`);
  }, [signedIn, router, id]);

  const soldOut = sc.taken >= sc.capacity && !existing && !claim;
  const price = single && sc.admission === "free" ? 100000 : sc.price ?? 0;
  const fee = single && sc.admission === "free" ? 0 : sc.fee ?? 0;
  const heldMs = heldAt === null ? HOLD_MS : HOLD_MS - (now - heldAt);
  const held = `${String(Math.floor(Math.max(0, heldMs) / 60000)).padStart(2, "0")}:${String(Math.floor((Math.max(0, heldMs) % 60000) / 1000)).padStart(2, "0")}`;
  const close = (
    <Link className="sp-btn sp-btn--ghost sp-btn--icon" href={`/screenings/${id}`} aria-label="Close">
      <X className="sp-icon" />
    </Link>
  );

  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={film.still ?? film.poster} alt="" className="fixed object-cover" style={{ inset: -40, width: "calc(100% + 80px)", height: "calc(100% + 80px)", filter: "blur(24px) brightness(.45)" }} />
      <div className="fixed inset-0" style={{ background: "rgba(0,0,0,.55)" }} />
      <div className="relative flex min-h-screen items-center justify-center p-0 md:p-8">
        <motion.div
          role="dialog"
          aria-label="Checkout"
          className="flex w-full max-w-[1000px] flex-col overflow-hidden md:flex-row md:rounded-[24px]"
          style={{ background: "var(--surface-200)", border: "1px solid var(--line)", boxShadow: "var(--shadow-modal)" }}
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 28 }}
        >
          <div className="flex flex-col gap-6 p-6 md:w-[400px] md:flex-none md:p-9" style={{ background: "#0a0a0a" }}>
            <div className="flex items-center justify-between">
              <span className="sp-overline">Your seat</span>
              {!soldOut && (
                <motion.span
                  className="sp-mono text-[12px]"
                  animate={{ color: heldMs < 60_000 ? "#ff5c6c" : "#f5b14c", scale: heldMs < 60_000 && heldMs > 0 ? [1, 1.06, 1] : 1 }}
                  transition={{ scale: { type: "tween", repeat: Infinity, duration: 1 } }}
                  style={{ padding: "6px 10px", borderRadius: 999, background: heldMs < 60_000 ? "var(--velvet-soft)" : "var(--marquee-soft)" }}
                  aria-live="polite"
                >
                  {heldMs > 0 ? `${claim ? "Claim within" : "Held for"} ${held}` : "Hold expired"}
                </motion.span>
              )}
            </div>
            <div className="flex items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={film.poster} alt="" className="w-[96px] rounded-[10px] object-cover" style={{ aspectRatio: "2/3" }} />
              <div className="flex flex-col gap-2">
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24, lineHeight: 1.05, letterSpacing: "-.025em" }}>{film.title}</span>
                <span className="text-[14px] leading-[21px] text-ink-muted">
                  {relativeDay(sc.startsAt, now)}
                  <br />
                  Lobby {fmtTime(sc.startsAt - LOBBY_MS)} · Film {fmtTime(sc.startsAt)}
                </span>
                <Badge tone={claim ? "free" : "premium"} style={{ alignSelf: "flex-start" }}>{claim ? "Waitlist seat" : "Single ticket"}</Badge>
              </div>
            </div>
            <div className="h-px bg-line" />
            <div className="flex flex-col gap-3 text-[14px]">
              <div className="flex justify-between text-ink-muted"><span>1 × Admission</span><span className="sp-mono">{naira(price)}</span></div>
              <div className="flex justify-between text-ink-muted"><span>Service fee</span><span className="sp-mono">{naira(fee)}</span></div>
              <div className="flex items-baseline justify-between pt-3" style={{ borderTop: "1px dashed #4a4a4a" }}>
                <b className="text-[15px]">Total</b>
                <b className="text-[28px]" style={{ letterSpacing: "-.02em" }}>{naira(price + fee)}</b>
              </div>
            </div>
            <div className="mt-auto flex flex-col gap-2.5 text-[12px] leading-[18px] text-ink-faint">
              <span>One seat per person. Your ticket is tied to your account and works for re-entry until the film ends.</span>
              <span>Refunds follow the <Link href="/help" style={{ color: "var(--ink-muted)" }}>screening refund policy</Link>.</span>
            </div>
          </div>

          {existing ? (
            <div className="flex flex-1 items-center p-9">
              <AdmissionCard bare tone="ok" icon={stateIcons.ended} title="You already have a seat" body={`Your ticket ${existing.code} for ${film.title} is confirmed. There's one seat per person.`} primary={{ label: "View ticket", onClick: () => router.push(`/screenings/${id}/confirmed`) }} />
            </div>
          ) : soldOut ? (
            <div className="flex flex-1 items-center p-9">
              <AdmissionCard bare tone="bad" icon={stateIcons.full} title="This screening is full" body={`All ${sc.capacity} seats for ${film.title} are taken. Join the waitlist and we'll email you the moment one opens.`} poster={film.poster} primary={{ label: "Join waitlist", onClick: () => { useStore.getState().joinWaitlist(id); router.push(`/screenings/${id}`); } }} secondary={{ label: "See other times", onClick: () => router.push(`/screenings/${id}`) }} />
            </div>
          ) : (
            <PaymentPanel
              title={claim ? "A seat opened for you" : "Pay for your ticket"}
              subtitle={claim ? "Claim it before the timer runs out, or it goes to the next person on the list." : undefined}
              onLate={() => router.push(`/screenings/${id}`)}
              total={price + fee}
              heldMs={heldMs}
              defaultEmail={email}
              onClose={close}
              onPay={async (method, _email, card) => {
                try {
                  await checkout.mutateAsync({ screeningId: id, method, email: _email, card, price: single ? { amount: price, fee } : undefined });
                  celebrate();
                  router.push(`/screenings/${id}/confirmed`);
                  return { ok: true };
                } catch (e) {
                  if (e instanceof PaymentError) return { ok: false, code: e.code, message: e.message };
                  return { ok: false, code: "declined", message: "Something went wrong. You weren't charged." };
                }
              }}
            />
          )}
        </motion.div>
      </div>
    </main>
  );
}
