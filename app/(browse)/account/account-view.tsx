"use client";

import { Check, Info, Ticket } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlays";
import { Avatar, Badge, Empty, Kv } from "@/components/ui/primitives";
import { AccountTabs } from "@/components/viewer/account-tabs";
import { TicketStub } from "@/components/viewer/ticket";
import { ticketTitle } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { films, people, plans, screenings, sessionState, type Screening } from "@/lib/data";
import { fmtDay, naira } from "@/lib/format";
import { useHydrated, useStore, type Ticket as T } from "@/lib/store";

export function AccountView() {
  const now = useNow();
  const hydrated = useHydrated();
  const tickets = useStore((s) => s.tickets);
  const hosted = useStore((s) => s.hosted);
  const plan = useStore((s) => s.plan);
  const renews = useStore((s) => s.planRenewsAt);
  const cancelled = useStore((s) => s.planCancelled);
  const cancelHosted = useStore((s) => s.cancelHosted);
  const [cancelId, setCancelId] = useState<string | null>(null);

  const upcoming = tickets
    .filter((t) => t.status !== "refunded")
    .map((t) => ({ t, sc: screenings.find((s) => s.id === t.screeningId) }))
    .filter((x): x is { t: T; sc: Screening } => !!x.sc && sessionState(x.sc, now) !== "ended" && x.sc.admission !== "private")
    .sort((a, b) => a.sc.startsAt - b.sc.startsAt);
  const hosting = hosted.filter((h) => h.startsAt + films[h.filmId].runtime * 60_000 > now);
  const p = plans[plan];

  return (
    <main className="page flex flex-col gap-8" style={{ paddingTop: 104 }}>
      <motion.div className="flex items-center gap-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Avatar initials={people.me.initials} tone="a1" size={72} />
        <div className="flex flex-col gap-1.5">
          <h1 className="display text-[30px] md:text-[36px]">{people.me.name}</h1>
          <span className="text-[14px] text-ink-faint">Member since March 2026 · Lagos · Times in WAT</span>
        </div>
      </motion.div>
      <AccountTabs />

      <div className="flex flex-col items-start gap-10 lg:flex-row">
        <section className="flex w-full min-w-0 flex-1 flex-col gap-5">
          <div className="flex items-baseline justify-between">
            <h2 className="m-0 text-[22px] font-bold">Your reservations</h2>
            <span className="text-[13px] text-ink-faint">{upcoming.length + hosting.length} upcoming</span>
          </div>
          {hydrated && upcoming.length + hosting.length === 0 && (
            <Empty icon={<Ticket className="sp-icon" style={{ width: 26, height: 26 }} />} title="No reservations yet" action={<ButtonLink href="/schedule" variant="primary">Browse the schedule</ButtonLink>}>
              Seats you reserve and screenings you host show up here.
            </Empty>
          )}
          <AnimatePresence initial={false}>
            {hydrated &&
              upcoming.map(({ t, sc }, k) => {
                const st = sessionState(sc, now);
                return (
                  <motion.div key={t.code} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ delay: k * 0.06 }}>
                    <TicketStub
                      sc={sc}
                      ticket={t}
                      badges={
                        <>
                          <Badge tone={t.status === "refund-requested" ? "leaving" : "free"}>{t.status === "refund-requested" ? "Refund requested" : "Confirmed"}</Badge>
                          {t.method === "plan" ? <Badge tone="members">Included with Premiere</Badge> : t.method === "rsvp" ? <Badge tone="free">Free RSVP</Badge> : <Badge tone="premium">Ticket</Badge>}
                          {st === "live" && <Badge tone="live">Live now</Badge>}
                        </>
                      }
                    >
                      <div className="mt-1 flex flex-wrap gap-2">
                        {st === "lobby" || st === "live" ? (
                          <ButtonLink size="sm" variant="primary" href={st === "live" ? `/screenings/${sc.id}/watch` : `/screenings/${sc.id}/lobby`}>{st === "live" ? "Join now" : "Enter lobby"}</ButtonLink>
                        ) : (
                          <ButtonLink size="sm" href={`/screenings/${sc.id}/confirmed`}>View ticket</ButtonLink>
                        )}
                        {t.amount > 0 && <ButtonLink size="sm" variant="ghost" href="/account/orders">Receipt</ButtonLink>}
                      </div>
                    </TicketStub>
                  </motion.div>
                );
              })}
            {hydrated &&
              hosting.map((h) => {
                const going = h.guests.filter((g) => g.status === "going").length;
                const pending = h.guests.filter((g) => g.status === "pending").length;
                const sc = { id: h.id, filmId: h.filmId, startsAt: h.startsAt, admission: "private" as const, capacity: 10, taken: going, label: "" };
                return (
                  <motion.div key={h.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}>
                    <TicketStub
                      sc={sc}
                      badges={<Badge tone="private">Private · You&apos;re hosting</Badge>}
                      stub={<><Kv k="Room" v="Private" /><Kv k="Voice" v={h.voice ? "On" : "Off"} /><Kv k="Guests" v={`${going} going`} /></>}
                    >
                      <span className="-mt-1 text-[13px] text-ink-muted">{going} going · {pending} pending</span>
                      <div className="flex flex-wrap gap-2">
                        <ButtonLink size="sm" href={`/host/${h.id}`}>Manage invites</ButtonLink>
                        <Button size="sm" variant="danger" onClick={() => setCancelId(h.id)}>Cancel screening</Button>
                      </div>
                    </TicketStub>
                  </motion.div>
                );
              })}
          </AnimatePresence>
        </section>

        <aside className="flex w-full flex-col gap-4 lg:w-[400px]">
          <motion.div className={`sp-plan ${plan === "premiere" ? "is-featured" : ""}`} style={{ width: "auto" }} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
            <div className="flex items-center justify-between">
              <span className="sp-overline">Your plan</span>
              <Badge tone={cancelled ? "leaving" : "free"}>{cancelled ? "Ends soon" : "Active"}</Badge>
            </div>
            <div className="sp-plan__name">{p.name}</div>
            <div className="sp-plan__price">{naira(p.price)} <small>/ month</small></div>
            <ul>
              {(plan === "premiere"
                ? ["Every premium open cinema", "4 private screenings a month, 10 guests each", "Voice & camera in private rooms"]
                : ["Free open screenings, within monthly limits", "Buy single tickets for premium screenings", "Chat and reactions in public rooms"]
              ).map((x) => (
                <li key={x}><Check className="sp-icon" style={{ width: 16, height: 16 }} />{x}</li>
              ))}
            </ul>
            {plan === "premiere" && renews && (
              <div className="border-t border-line pt-3.5 text-[13px] text-ink-muted">
                {cancelled ? "Ends" : "Renews"} <b className="text-ink">{fmtDay(renews)}</b> · Visa ending 4081
              </div>
            )}
            <div className="flex gap-2">
              {plan === "premiere" ? (
                <>
                  <ButtonLink size="sm" href="/plans" className="flex-1">Change plan</ButtonLink>
                  <ButtonLink size="sm" variant="ghost" href="/account/plan" className="flex-1">{cancelled ? "Resume renewal" : "Cancel renewal"}</ButtonLink>
                </>
              ) : (
                <ButtonLink size="sm" variant="primary" href="/plans" className="flex-1">Upgrade to Premiere</ButtonLink>
              )}
            </div>
          </motion.div>
          {plan === "premiere" && (
            <div className="sp-alert sp-alert--info" style={{ maxWidth: "none" }}>
              <Info className="sp-icon" style={{ width: 20, height: 20 }} />
              <div>
                <div className="sp-alert__title">Your card expires in December</div>
                <div className="sp-alert__text">Update it before 28 Dec so your plan renews without a gap. Tickets you&apos;ve bought stay valid either way.</div>
              </div>
            </div>
          )}
          <div className="panel flex flex-col gap-3 p-5">
            <b className="text-[15px]">Recent receipts</b>
            {tickets.filter((t) => t.amount > 0).slice(0, 3).map((t) => (
              <div key={t.code} className="flex justify-between text-[13px] text-ink-muted">
                <span>{ticketTitle(t.screeningId).title} {ticketTitle(t.screeningId).kind} · {fmtDay(t.createdAt).split(" ").slice(1).join(" ")}</span>
                <span className="sp-mono">{naira(t.amount + t.fee)}</span>
              </div>
            ))}
            <Link href="/account/orders" className="text-[13px]" style={{ color: "var(--marquee)" }}>All orders ›</Link>
          </div>
        </aside>
      </div>

      <Modal
        open={!!cancelId}
        onOpenChange={(v) => !v && setCancelId(null)}
        title="Cancel this screening?"
        description="Everyone invited gets an email straight away. You can schedule another one any time this month."
        footer={<><Button onClick={() => setCancelId(null)}>Keep it</Button><Button variant="danger" onClick={() => { cancelHosted(cancelId!); setCancelId(null); toast("Screening cancelled. Guests were notified."); }}>Cancel screening</Button></>}
      />
    </main>
  );
}
