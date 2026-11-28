"use client";

import { CalendarPlus, Check, Info, UserPlus } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlays";
import { Countdown, Field, Panel } from "@/components/ui/primitives";
import { downloadIcs, TicketStub } from "@/components/viewer/ticket";
import { useNow } from "@/lib/clock";
import { films, LOBBY_MS, screeningById, sessionState } from "@/lib/data";
import { fmtTime, naira } from "@/lib/format";
import { useHydrated, useStore, useTicketFor } from "@/lib/store";

const ease = [0.2, 0.8, 0.2, 1] as const;

export function ConfirmedView({ id }: { id: string }) {
  const sc = screeningById(id);
  if (!sc) notFound();
  const film = films[sc.filmId];
  const ticket = useTicketFor(id);
  const email = useStore((s) => s.email);
  const plan = useStore((s) => s.plan);
  const lead = useStore((s) => s.settings.reminderLead);
  const now = useNow();
  const [invite, setInvite] = useState(false);
  const [friend, setFriend] = useState("");
  const st = sessionState(sc, now);
  const hydrated = useHydrated();

  if (!hydrated) return <main className="min-h-screen" />;
  if (!ticket)
    return (
      <main className="page" style={{ paddingTop: 140 }}>
        <Panel title="No ticket yet" style={{ maxWidth: 520, margin: "0 auto" }}>
          <span className="text-ink-muted">You don&apos;t have a seat for {film.title} yet.</span>
          <ButtonLink href={`/screenings/${id}`} variant="primary">See showtimes</ButtonLink>
        </Panel>
      </main>
    );

  const steps = [
    [sc.startsAt - lead * 60_000, "We send a reminder with a link to the lobby."],
    [sc.startsAt - LOBBY_MS, "The lobby opens. Test your sound and captions."],
    [sc.startsAt, "Everyone starts together. Arriving late? You'll join where the room is."],
  ] as const;

  return (
    <main className="relative min-h-screen pb-20" style={{ paddingTop: 68 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={film.still ?? film.poster} alt="" className="absolute left-0 top-[68px] h-[520px] w-full object-cover opacity-30" />
      <div className="absolute left-0 top-[68px] h-[520px] w-full" style={{ background: "linear-gradient(0deg,#000,rgba(0,0,0,.2))" }} />
      <div className="relative mx-auto flex max-w-[1200px] flex-col items-start gap-12 px-4 pt-12 md:px-12 md:pt-[72px] lg:flex-row">
        <motion.div className="flex flex-1 flex-col gap-5" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.08 } } }}>
          <motion.span variants={{ h: { scale: 0, rotate: -90 }, s: { scale: 1, rotate: 0, transition: { type: "spring", stiffness: 300, damping: 15 } } }} className="grid h-16 w-16 place-items-center rounded-full" style={{ background: "var(--success)", color: "#000" }}>
            <Check className="sp-icon" style={{ width: 32, height: 32, strokeWidth: 2.5 }} />
          </motion.span>
          <motion.h1 variants={fade} className="display text-[44px] md:text-[58px]">You&apos;re in.</motion.h1>
          <motion.p variants={fade} className="m-0 max-w-[520px] text-[18px] leading-[27px] text-[#d6d6d6]">
            Your seat for <b>{film.title}</b> is confirmed. We emailed your ticket{ticket.amount ? " and receipt" : ""} to {email} and will remind you {lead} minutes before.
          </motion.p>
          <motion.div variants={fade} className="flex flex-wrap gap-2.5">
            {st === "lobby" || st === "live" ? (
              <ButtonLink variant="primary" size="lg" href={`/screenings/${id}/lobby`}>Enter the lobby</ButtonLink>
            ) : (
              <Button variant="primary" size="lg" onClick={() => { downloadIcs(sc); toast.success("Added to your calendar"); }}>
                <CalendarPlus className="sp-icon" />
                Add to calendar
              </Button>
            )}
            <Button size="lg" onClick={() => setInvite(true)}>
              <UserPlus className="sp-icon" />
              Invite friends to this screening
            </Button>
          </motion.div>
          <motion.div variants={fade}>
            <Panel title="What happens next" style={{ maxWidth: 560 }}>
              <ol className="m-0 flex flex-col gap-3 p-0" style={{ listStyle: "none" }}>
                {steps.map(([t, text], k) => {
                  const done = now >= t;
                  return (
                    <motion.li key={k} className="flex gap-3 text-[14px] leading-[21px] text-[#d6d6d6]" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + k * 0.1, ease }}>
                      <span className="mt-0.5 grid h-5 w-5 flex-none place-items-center rounded-full text-[11px] font-bold" style={{ background: done ? "var(--success)" : "var(--surface-400)", color: done ? "#000" : "var(--ink-muted)" }}>
                        {done ? <Check className="sp-icon" style={{ width: 12, height: 12, strokeWidth: 3 }} /> : k + 1}
                      </span>
                      <span>
                        <b>{fmtTime(t)}</b> · {text}
                      </span>
                    </motion.li>
                  );
                })}
              </ol>
            </Panel>
          </motion.div>
        </motion.div>

        <div className="flex w-full flex-col gap-3.5 lg:w-[520px]">
          <TicketStub sc={sc} ticket={ticket} stub={<><div className="sp-kv"><dt>Admit</dt><dd>One</dd></div><div className="sp-kv"><dt>Code</dt><dd className="sp-mono" style={{ fontSize: 13 }}>{ticket.code}</dd></div></>} />
          {st === "scheduled" && (
            <Panel title="Lobby opens in">
              <Countdown ms={sc.startsAt - LOBBY_MS - now} size={44} hours />
              <Button variant="primary" disabled>Enter lobby at {fmtTime(sc.startsAt - LOBBY_MS)}</Button>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => { downloadIcs(sc); toast.success("Added to your calendar"); }}><CalendarPlus className="sp-icon" />Calendar</Button>
                <ButtonLink href="/account/orders">Receipt</ButtonLink>
              </div>
              <span className="text-[12px] text-ink-faint">Your ticket is tied to your account; you don&apos;t need to show it. <Link href="/help" style={{ color: "var(--ink-muted)" }}>Refund policy</Link></span>
            </Panel>
          )}
          {ticket.amount > 0 && (
            <Panel>
              <div className="flex justify-between text-[14px]"><span className="text-ink-muted">Admission</span><span className="sp-mono">{naira(ticket.amount)}</span></div>
              <div className="flex justify-between text-[14px]"><span className="text-ink-muted">Service fee</span><span className="sp-mono">{naira(ticket.fee)}</span></div>
              <div className="flex justify-between border-t border-line pt-2.5 text-[15px] font-bold"><span>Paid with {ticket.method === "card" ? "Visa ••4081" : ticket.method === "transfer" ? "bank transfer" : "USSD"}</span><span className="sp-mono">{naira(ticket.amount + ticket.fee)}</span></div>
              <Link href="/account/orders" className="text-[13px] text-ink-muted">Download receipt (PDF)</Link>
            </Panel>
          )}
          {plan !== "premiere" && (
            <div className="sp-alert sp-alert--info" style={{ maxWidth: "none" }}>
              <Info className="sp-icon" style={{ width: 20, height: 20 }} />
              <div>
                <div className="sp-alert__title">Premiere includes screenings like this</div>
                <div className="sp-alert__text">Upgrade and future premium screenings are included, with private watch parties too. <Link href="/plans" style={{ color: "var(--marquee)" }}>See plans</Link></div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={invite}
        onOpenChange={setInvite}
        title="Invite friends"
        description={`Share ${film.title} at ${fmtTime(sc.startsAt)}. Friends get their own seat; you'll see who's going.`}
        footer={
          <>
            <Button onClick={() => { navigator.clipboard?.writeText(`${window.location.origin}/screenings/${id}`); toast("Link copied"); }}>Copy link</Button>
            <Button variant="primary" disabled={!/.+@.+\..+/.test(friend)} onClick={() => { toast.success(`Invite sent to ${friend}`); setFriend(""); setInvite(false); }}>Send invite</Button>
          </>
        }
      >
        <Field label="Friend's email" style={{ marginTop: 16 }}>
          <input className="sp-input" type="email" value={friend} onChange={(e) => setFriend(e.target.value)} placeholder="name@example.com" />
        </Field>
      </Modal>
    </main>
  );
}

const fade = { h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } };
