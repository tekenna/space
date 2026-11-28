"use client";

import { CalendarPlus, Check, Radio, Share2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlays";
import { Badge, Rating } from "@/components/ui/primitives";
import { celebrate } from "@/components/viewer/admission";
import { PosterCard } from "@/components/viewer/cards";
import { PaymentPanel } from "@/components/viewer/payment";
import { AdmissionCard } from "@/components/viewer/states";
import { useStateCard } from "@/components/viewer/state-dialog";
import { eventBySlug } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { screenings } from "@/lib/data";
import { fmtDay, fmtTime, naira, runtime } from "@/lib/format";
import { useStore } from "@/lib/store";

const ease = [0.2, 0.8, 0.2, 1] as const;

export function EventView({ slug }: { slug: string }) {
  const ev = eventBySlug(slug);
  if (!ev) notFound();
  const router = useRouter();
  const now = useNow();
  const email = useStore((s) => s.email);
  const signedIn = useStore((s) => s.signedIn);
  const addTicket = useStore((s) => s.addTicket);
  const held = useStore((s) => s.tickets.find((t) => t.screeningId.startsWith(`event:${slug}`)));
  const [tierId, setTierId] = useState(ev.tiers[ev.tiers.length - 1].id);
  const [pay, setPay] = useState(false);
  const tier = ev.tiers.find((t) => t.id === tierId)!;
  const cancelledCard = useStateCard("cancelled", undefined, { title: ev.title, amount: naira(ev.tiers[0].price + ev.tiers[0].fee), poster: ev.image });
  const rescheduledCard = useStateCard("rescheduled", undefined, { when: `${fmtDay(ev.startsAt)}, ${fmtTime(ev.startsAt)}`, until: fmtDay(ev.startsAt - 86400_000), poster: ev.image, code: held?.code ?? "" });
  const onAir = ev.status === "on-air";
  const more = screenings.filter((s) => ["metropolis-live", "caligari-wed", "phantom-fri"].includes(s.id));

  const steps = [
    [ev.startsAt - 15 * 60_000, "Doors open", "Join the pre-show and test your sound."],
    [ev.startsAt, "Film + live score", `Broadcast runs about ${ev.delaySec} seconds behind the room.`],
    [ev.startsAt + 100 * 60_000, "Q&A", "VIP questions go to the stage first."],
  ] as const;

  return (
    <main>
      <section className="relative h-[460px] overflow-hidden md:h-[560px]">
        { }
        <motion.img src={ev.image} alt="" className="absolute inset-0 h-full w-full object-cover" initial={{ scale: 1.1 }} animate={{ scale: 1 }} transition={{ duration: 1.6, ease }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(0deg,#000 4%,rgba(0,0,0,.25) 55%,rgba(0,0,0,.6))" }} />
        <motion.div className="absolute inset-x-4 bottom-10 flex flex-col gap-4 md:inset-x-12" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.6, ease }}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg text-[12px] font-extrabold" style={{ background: "#2c2140" }}>{ev.orgInitials}</span>
            <span className="text-[14px] font-semibold text-ink-muted">{ev.org} presents</span>
            {onAir ? <Badge tone="live">On air now</Badge> : ev.status === "cancelled" ? <Badge tone="soldout">Cancelled</Badge> : ev.status === "rescheduled" ? <Badge tone="leaving">Rescheduled</Badge> : <Badge tone="onart">Live event</Badge>}
          </div>
          <h1 className="display text-[40px] md:text-[64px]">{ev.title}</h1>
          <div className="flex flex-wrap items-center gap-2.5 text-[14px] font-semibold text-[#d6d6d6]">
            <span>{fmtDay(ev.startsAt)} · {fmtTime(ev.startsAt)} WAT</span><span className="text-[#6b6b6b]">•</span><span>{runtime(ev.durationMin)}</span><span className="text-[#6b6b6b]">•</span><span>Live broadcast</span><span className="text-[#6b6b6b]">•</span><Rating>PG</Rating>
          </div>
        </motion.div>
      </section>

      <div className="page flex flex-col items-start gap-12 lg:flex-row" style={{ paddingTop: 24 }}>
        <div className="flex w-full min-w-0 flex-1 flex-col gap-12">
          <p className="m-0 max-w-[720px] text-[18px] leading-[27px] text-[#d6d6d6]">{ev.summary}</p>
          <section className="flex flex-col gap-4">
            <h2 className="m-0 text-[22px] font-bold">How it works</h2>
            <div className="grid gap-3 md:grid-cols-3">
              {steps.map(([t, title, d], k) => (
                <motion.div key={title} className="panel flex flex-col gap-1.5 p-5" initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.08 }}>
                  <span className="sp-mono text-[13px]" style={{ color: "var(--marquee)" }}>{fmtTime(t)}</span>
                  <b>{title}</b>
                  <span className="text-[13px] text-ink-muted">{d}</span>
                </motion.div>
              ))}
            </div>
          </section>
          <section className="flex flex-col gap-4">
            <h2 className="m-0 text-[22px] font-bold">About the organizer</h2>
            <div className="panel flex items-center gap-4 p-5">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-lg text-[14px] font-extrabold" style={{ background: "#2c2140" }}>{ev.orgInitials}</span>
              <div className="flex flex-1 flex-col"><b>{ev.org}</b><span className="text-[13px] text-ink-muted">Repertory screenings and live-scored silents. Support: {ev.support}</span></div>
              <Button onClick={() => toast.success(`Following ${ev.org}`)}>Follow</Button>
            </div>
          </section>
          <section className="flex flex-col gap-4">
            <h2 className="m-0 text-[22px] font-bold">More from {ev.org}</h2>
            <div className="flex gap-4 overflow-x-auto pb-2">{more.map((s) => <PosterCard key={s.id} sc={s} />)}</div>
          </section>
        </div>

        <aside className="flex w-full flex-col gap-3 lg:sticky lg:top-[96px] lg:w-[400px]">
          <div className="panel flex flex-col gap-4 p-6">
            {ev.status === "cancelled" ? (
              <AdmissionCard bare {...cancelledCard} />
            ) : held && ev.status === "rescheduled" ? (
              <AdmissionCard bare {...rescheduledCard} />
            ) : held ? (
              <motion.div className="flex flex-col gap-3" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
                <span className="flex items-center gap-2 font-bold" style={{ color: "var(--success)" }}><Check className="sp-icon" />You have a ticket</span>
                <span className="text-[14px] text-ink-muted">Code <span className="sp-mono text-ink">{held.code}</span>. It works for re-entry until the event ends.</span>
                {onAir ? <ButtonLink variant="primary" size="lg" href={`/events/${slug}/live`}><Radio className="sp-icon" />Watch live</ButtonLink> : <Button size="lg" onClick={() => toast("We'll remind you before doors open")}>Remind me</Button>}
              </motion.div>
            ) : (
              <>
                <b className="text-[17px]">Choose a ticket</b>
                <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Ticket tier">
                  {ev.tiers.map((t) => {
                    const on = t.id === tierId;
                    return (
                      <motion.label key={t.id} layout className="relative flex cursor-pointer items-start gap-3 rounded-lg p-4" style={{ border: on ? "2px solid var(--marquee)" : "1px solid var(--line-strong)", background: on ? "#f5b14c0f" : "transparent" }} whileTap={{ scale: 0.99 }}>
                        <span className="sp-check"><input type="radio" name="tier" checked={on} onChange={() => setTierId(t.id)} /></span>
                        <div className="flex flex-1 flex-col gap-1">
                          <b>{t.name}</b>
                          <span className="text-[13px] text-ink-muted">{t.perks.join(", ")}</span>
                          <span className="text-[12px] font-semibold" style={{ color: t.left < 10 ? "var(--live)" : "var(--ink-faint)" }}>{t.left < 10 ? `Only ${t.left} left` : `${t.left} left`}</span>
                        </div>
                        <b className="sp-mono">{naira(t.price)}</b>
                      </motion.label>
                    );
                  })}
                </div>
                <div className="flex flex-col gap-2 border-t border-line pt-3 text-[14px]">
                  <div className="flex justify-between text-ink-muted"><span>{tier.name} ticket</span><span className="sp-mono">{naira(tier.price)}</span></div>
                  <div className="flex justify-between text-ink-muted"><span>Processing fee</span><span className="sp-mono">{naira(tier.fee)}</span></div>
                  <div className="flex justify-between font-bold"><span>Total</span>
                    <AnimatePresence mode="popLayout"><motion.span key={tier.id} className="sp-mono" initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }}>{naira(tier.price + tier.fee)}</motion.span></AnimatePresence>
                  </div>
                </div>
                <Button variant="primary" size="lg" onClick={() => (signedIn ? setPay(true) : router.push(`/sign-in?next=/events/${slug}`))}>Buy {tier.name} ticket</Button>
                <span className="text-[12px] leading-[18px] text-ink-faint">One ticket per person. {ev.refund} Premiere doesn&apos;t include business events.</span>
              </>
            )}
          </div>
          <div className="flex gap-2">
            <Button className="flex-1" onClick={() => toast.success("Added to your calendar")}><CalendarPlus className="sp-icon" />Add to calendar</Button>
            <Button className="flex-1" onClick={() => { navigator.clipboard?.writeText(window.location.href); toast("Link copied"); }}><Share2 className="sp-icon" />Share</Button>
          </div>
          {now > 0 && <Link href="/search?q=events" className="text-center text-[13px] text-ink-faint">More live events ›</Link>}
        </aside>
      </div>

      <Modal open={pay} onOpenChange={setPay} title={`${tier.name} ticket`} bare width={560}>
        <div className="sp-modal" style={{ width: "100%" }}>
          <PaymentPanel
            title={`${ev.title} · ${tier.name}`}
            subtitle={`${ev.org} is the organizer. Payments are processed by Paystack.`}
            total={tier.price + tier.fee}
            defaultEmail={email}
            onClose={<button type="button" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label="Close" onClick={() => setPay(false)}><X className="sp-icon" /></button>}
            note="Your ticket is issued after payment is verified."
            onPay={async (method, _e, card) => {
              await new Promise((r) => setTimeout(r, 1400));
              if ((card ?? "").replace(/\D/g, "").endsWith("0002")) return { ok: false, code: "declined", message: "Your bank declined the payment. You weren't charged." };
              addTicket(`event:${slug}:${tier.id}`, method, { amount: tier.price, fee: tier.fee });
              setPay(false);
              celebrate();
              toast.success("You're in", { description: `${tier.name} ticket for ${ev.title}` });
              return { ok: true };
            }}
          />
        </div>
      </Modal>
    </main>
  );
}
