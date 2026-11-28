"use client";

import { ArrowLeft, Hand, Send } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { notFound, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Status, Tabs } from "@/components/ui/primitives";
import { ChatList, Composer, FloatingLayer, Reactions } from "@/components/viewer/chat";
import { AdmissionCard, stateIcons } from "@/components/viewer/states";
import { eventBySlug } from "@/lib/api";
import { nowSnapshot, useNow } from "@/lib/clock";
import type { Screening } from "@/lib/data";
import { useRoom } from "@/lib/room";
import { useHydrated, useStore } from "@/lib/store";

/**
 * Business broadcast viewer (FR-07): HLS from the organizer's RTMPS ingest,
 * viewers ride the live edge (~15 s behind), and a holding screen covers
 * encoder drops instead of a frozen frame.
 */
export function BroadcastView({ slug }: { slug: string }) {
  const ev = eventBySlug(slug);
  if (!ev) notFound();
  const router = useRouter();
  const hydrated = useHydrated();
  const ticket = useStore((s) => s.tickets.find((t) => t.screeningId.startsWith(`event:${slug}`)));
  const vip = ticket?.screeningId.endsWith(":vip");
  const sc = useMemo<Screening>(() => ({ id: `event-${slug}`, filmId: "nosferatu", startsAt: ev.startsAt, admission: "event", capacity: 500, taken: 431, label: "Live event" }), [slug, ev.startsAt]);
  const room = useRoom(sc, "live");
  const [signal, setSignal] = useState<"live" | "lost">("live");
  const [lostAt, setLostAt] = useState(0);
  const now = useNow();
  const lostFor = signal === "lost" ? Math.max(0, Math.floor((now - lostAt) / 1000)) : 0;
  const [tab, setTab] = useState("chat");
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState<string[]>([]);

  // Simulated encoder drop a little after joining, then recovery to the live edge
  useEffect(() => {
    const drop = setTimeout(() => { setLostAt(nowSnapshot()); setSignal("lost"); }, 20000);
    const back = setTimeout(() => { setSignal("live"); toast("Back at the live edge"); }, 34000);
    return () => { clearTimeout(drop); clearTimeout(back); };
  }, []);

  if (hydrated && !ticket)
    return (
      <main className="grid min-h-screen place-items-center p-4">
        <div className="w-full max-w-[460px]">
          <AdmissionCard tone="warn" icon={stateIcons.claim} title="You need a ticket for this event" body={`${ev.org} sells tickets for ${ev.title}. Premiere doesn't include business events.`} primary={{ label: "Get a ticket", onClick: () => router.push(`/events/${slug}`) }} />
        </div>
      </main>
    );

  return (
    <main className="flex min-h-screen flex-col bg-black md:h-screen md:flex-row">
      <section className="relative flex aspect-video w-full items-center overflow-hidden md:aspect-auto md:flex-1">
        { }
        <motion.img src={ev.image} alt={ev.title} className="h-full w-full object-cover" animate={signal === "live" ? { scale: [1, 1.04, 1] } : { scale: 1, filter: "blur(8px) brightness(.3)" }} transition={{ duration: signal === "live" ? 30 : 0.6, repeat: signal === "live" ? Infinity : 0 }} />
        <FloatingLayer items={room.floating} />
        <div className="absolute inset-x-0 top-0 flex items-start gap-4 p-5" style={{ background: "linear-gradient(180deg,rgba(0,0,0,.85),rgba(0,0,0,0))" }}>
          <button type="button" className="sp-btn sp-btn--glass sp-btn--icon" aria-label="Leave" onClick={() => router.push(`/events/${slug}`)}><ArrowLeft className="sp-icon" /></button>
          <div className="flex min-w-0 flex-col gap-1">
            <span style={{ font: "700 21px/1.05 var(--font-display)", letterSpacing: "-.025em" }}>{ev.title}</span>
            <span className="text-[13px] text-ink-muted">{ev.org} · {room.present} watching</span>
          </div>
          <span className="flex-1" />
          <Badge tone="live">Live</Badge>
        </div>
        <div className="absolute bottom-4 left-5 flex items-center gap-3">
          <span className="sp-synced" style={{ color: signal === "live" ? undefined : "#f0c04a" }}>{signal === "live" ? "Live edge" : "Waiting for signal"}</span>
          <span className="text-[12px] text-ink-faint">About {ev.delaySec} s behind the stage</span>
        </div>

        <AnimatePresence>
          {signal === "lost" && (
            <motion.div className="absolute inset-0 grid place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex max-w-[420px] flex-col items-center gap-3 text-center">
                <Badge tone="onart">{ev.org}</Badge>
                <motion.span style={{ font: "700 34px var(--font-display)", letterSpacing: "-.02em" }} animate={{ opacity: [1, 0.6, 1] }} transition={{ duration: 2.4, repeat: Infinity }}>We&apos;ll be right back</motion.span>
                <span className="text-[14px] text-ink-muted">The band is resetting. The stream will resume here automatically.</span>
                <Status tone="warn">Signal lost · 0:{String(lostFor).padStart(2, "0")}</Status>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <aside className="flex min-h-[420px] w-full flex-none flex-col border-l border-line md:w-[380px]" style={{ background: "var(--surface-200)" }}>
        <div className="px-[22px] pt-5">
          <Tabs label="Event panel" value={tab} onChange={setTab} tabs={[{ value: "chat", label: "Chat" }, { value: "qa", label: "Q&A" }]} />
        </div>
        {tab === "chat" ? (
          <>
            <ChatList messages={room.messages} onReport={room.report} onMute={room.mute} />
            <div className="flex flex-col gap-2.5 px-[22px] pb-[22px]">
              <Reactions counts={room.counts} onReact={room.react} order={["👏", "❤️", "🔥", "😮"]} />
              <Composer onSend={room.send} placeholder="Message the audience" />
              <span className="text-[11px] text-ink-faint">The stage sees chat about {ev.delaySec} seconds after you do.</span>
            </div>
          </>
        ) : (
          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-[22px] py-5">
            <span className="text-[13px] text-ink-muted">{vip ? "Your VIP ticket lets you ask questions on air. They go to the moderator first." : "Questions on air are for VIP ticket holders. You can still upvote and read answers."}</span>
            {["What inspired the new score?", "How long did rehearsals take?"].concat(asked).map((q, i) => (
              <motion.div key={q + i} className="flex items-center gap-3 rounded-lg p-3" style={{ background: "var(--surface-300)" }} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                <Hand className="sp-icon text-ink-faint" />
                <span className="flex-1 text-[14px]">{q}</span>
                {i >= 2 && <Badge tone="premium">Yours</Badge>}
              </motion.div>
            ))}
            {vip && (
              <form className="sp-composer mt-auto" onSubmit={(e) => { e.preventDefault(); if (!question.trim()) return; setAsked((a) => [...a, question.trim()]); setQuestion(""); toast.success("Question sent to the moderator"); }}>
                <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask the musicians" aria-label="Ask a question" className="h-full flex-1 bg-transparent outline-none" style={{ color: "var(--ink)" }} />
                <Button type="submit" variant="primary" icon style={{ width: 36, height: 36 }} aria-label="Send question"><Send className="sp-icon" style={{ width: 16, height: 16 }} /></Button>
              </form>
            )}
          </div>
        )}
      </aside>
    </main>
  );
}
