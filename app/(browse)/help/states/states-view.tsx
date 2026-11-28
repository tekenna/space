"use client";

import { Check, Play, WifiOff, Lock } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Badge, Status } from "@/components/ui/primitives";
import { AdmissionCard } from "@/components/viewer/states";
import { useStateCard, type StateKind } from "@/components/viewer/state-dialog";
import { screeningById } from "@/lib/data";

/**
 * Help: every admission/payment/access message and every player state, as on
 * the design's edge-case boards. Each card is the live component the app
 * shows, so its actions work here too.
 */
const cards: [StateKind, string?, Record<string, string>?][] = [
  ["full", "phantom-tonight"],
  ["waitlist", "phantom-tonight"],
  ["claim", "phantom-tonight", { left: "09:41" }],
  ["region", "notld-midnight", { region: "GH" }],
  ["invite", "charade-party"],
  ["limit", "detour-tonight"],
  ["declined" as StateKind, "charade-tonight"],
  ["pending" as StateKind, "charade-tonight"],
  ["late", "charade-tonight", { amount: "₦2,650" }],
  ["cancelled", undefined, { title: "Nosferatu with a live score", amount: "₦5,000", poster: "/posters/nosferatu.jpg" }],
  ["rescheduled", undefined, { when: "Sun 6 Dec, 7:00 PM", until: "5 Dec", poster: "/posters/nosferatu.jpg" }],
  ["ended", "charade-tonight"],
  ["removed"],
  ["plan-ending"],
  ["device"],
];

export function StatesView() {
  return (
    <main className="page flex flex-col gap-12" style={{ paddingTop: 104 }}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="flex max-w-[780px] flex-col gap-2">
          <span className="sp-overline">Help</span>
          <h1 className="display text-[32px] md:text-[38px]">Admission, payment &amp; access states</h1>
          <p className="m-0 text-[15px] leading-[23px] text-ink-muted">Every time admission fails or changes, Space says what happened and what to do next. These appear as dialogs on desktop and bottom sheets on mobile. The primary action comes first; there&apos;s never a dead end.</p>
        </div>
        <div className="flex gap-4 text-[13px] text-ink-muted"><Status tone="bad">Blocked</Status><Status tone="warn">Needs action</Status><Status tone="ok">Resolved</Status></div>
      </div>

      <section className="grid gap-x-6 gap-y-7 md:grid-cols-2 xl:grid-cols-3">
        {cards.map(([kind, id, extra], k) => (
          <motion.div key={kind + k} className="flex flex-col gap-2.5" initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (k % 3) * 0.06 }}>
            <StateTile kind={kind} id={id} extra={extra} />
          </motion.div>
        ))}
      </section>

      <section className="flex flex-col gap-6">
        <div className="flex max-w-[780px] flex-col gap-2">
          <h2 className="display text-[28px]">Player states</h2>
          <p className="m-0 text-[15px] leading-[23px] text-ink-muted">Everything the player can show between the lobby and the credits. All screenings run on one server clock, so every state resolves back to the shared playhead.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          <Frame still="/stills/charade.jpg" title="Showtime: tap to start" text="At showtime the lobby turns into the player. Browsers block autoplay with sound, so we ask for one click, then seek to the shared playhead." dim>
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="sp-round sp-round--fill" style={{ width: 56, height: 56 }}><Play className="sp-icon" style={{ fill: "#000", stroke: "#000" }} /></span>
              <b>Charade is starting</b>
              <span className="text-[12px] text-ink-muted">Tap to start. Your browser needs one click before it plays sound.</span>
            </div>
          </Frame>
          <Frame still="/stills/charade.jpg" title="Joining late" text="Late arrivals and returning viewers land on the current moment (FR-02). A toast says where they joined; there is no way to rewind in a public screening." bar="In sync">
            <span className="sp-toast" style={{ minWidth: 0, fontSize: 12, padding: "8px 12px" }}><Check className="sp-icon" />You joined at 0:41:12, where the room is</span>
          </Frame>
          <Frame still="/stills/charade.jpg" title="Drift correction" text="When the player drifts more than 2 seconds from the server clock it seeks back silently; the sync pill turns amber while it does." bar="Catching up…" amber />
          <Frame still="/stills/charade.jpg" title="Connection lost" text="Retries automatically with backoff. After reconnect the viewer jumps to the canonical playhead, not where they left off." dim>
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="sp-spinner" />
              <b>Reconnecting…</b>
              <span className="text-[12px] text-ink-muted">Your connection dropped. We&apos;ll put you back at the live moment, about 0:44:30.</span>
              <div className="flex gap-2"><Button size="sm"><WifiOff className="sp-icon" />Try now</Button><Button size="sm" variant="ghost">Switch to data saver</Button></div>
            </div>
          </Frame>
          <Frame still="/stills/nosferatu.jpg" title="Broadcast signal lost (business events)" text="When the encoder drops, viewers see the organizer's holding screen instead of a frozen frame, then return to the live edge." dim>
            <div className="flex flex-col items-center gap-2 text-center">
              <Badge tone="onart">Lagos Film Society</Badge>
              <b style={{ font: "700 20px var(--font-display)" }}>We&apos;ll be right back</b>
              <span className="text-[12px] text-ink-muted">The band is resetting. The stream will resume here automatically.</span>
              <Status tone="warn">Signal lost · 0:42</Status>
            </div>
          </Frame>
          <Frame still="/stills/charade.jpg" title="Access revoked mid-session" text="Refunds, removals and rights changes stop playback at the next token refresh and always explain why (§3)." dim>
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="grid h-10 w-10 place-items-center rounded-full" style={{ background: "#2a0f12", color: "var(--live)" }}><Lock className="sp-icon" /></span>
              <b>Your access to this screening ended</b>
              <span className="text-[12px] text-ink-muted">Your ticket was refunded at your request, so playback has stopped. Chat and reactions are closed for you.</span>
              <Button size="sm">Browse other screenings</Button>
            </div>
          </Frame>
        </div>
      </section>
    </main>
  );
}

const overlines: Partial<Record<string, string>> = { declined: "Payment", pending: "Payment" };

function StateTile({ kind, id, extra }: { kind: StateKind; id?: string; extra?: Record<string, string> }) {
  const sc = id ? screeningById(id) : undefined;
  const real = kind === ("declined" as StateKind) || kind === ("pending" as StateKind) ? null : kind;
  const card = useStateCard(real ?? "late", sc, extra);
  const label = card.overline ?? overlines[kind];
  return (
    <>
      <span className="eyebrow" style={{ letterSpacing: ".14em" }}>{label ?? overlines[kind]}</span>
      {kind === ("declined" as StateKind) ? (
        <AdmissionCard tone="bad" icon={card.icon} title="Payment didn't go through" body={<>Your bank declined the card ending 4081. Nothing was charged. Your seat is held for another <b className="text-ink">8:12</b>.</>} primary={{ label: "Try again" }} secondary={{ label: "Pay by bank transfer" }} />
      ) : kind === ("pending" as StateKind) ? (
        <AdmissionCard tone="warn" icon={<span className="sp-spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />} title="Confirming your payment" body="Paystack is confirming the transfer with your bank. This usually takes under a minute. Don't close this page; we'll also email you." footer={<span className="sp-mono text-[12px] text-ink-faint">Checking… reference PSK-48219</span>} />
      ) : (
        <AdmissionCard {...card} overline={undefined} />
      )}
    </>
  );
}

function Frame({ still, title, text, children, dim, bar, amber }: { still: string; title: string; text: string; children?: React.ReactNode; dim?: boolean; bar?: string; amber?: boolean }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-lg" style={{ aspectRatio: "16/9", background: "#000" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={still} alt="" className="h-full w-full object-cover" style={{ filter: dim ? "brightness(.35)" : undefined }} />
        {children && <div className="absolute inset-0 grid place-items-center p-4">{children}</div>}
        {bar && (
          <div className="sp-player-bar absolute inset-x-0 bottom-0" style={{ padding: "16px 14px 12px" }}>
            <div className="sp-progress"><div className="sp-progress__fill" style={{ width: "36%" }} /><div className="sp-progress__head" style={{ left: "36%" }} /></div>
            <div className="sp-player-row"><span className="sp-synced" style={amber ? { color: "#f0c04a" } : undefined}>{bar}</span><span className="sp-mono text-[11px] text-ink-muted">00:41:12 / 01:53:00</span></div>
          </div>
        )}
      </div>
      <b className="text-[15px]">{title}</b>
      <span className="text-[13px] leading-[19px] text-ink-muted">{text}</span>
    </div>
  );
}
