"use client";

import { Calendar, CalendarPlus, CircleAlert, Clock, Hourglass, Info, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, Avatars } from "@/components/ui/primitives";
import { celebrate } from "@/components/viewer/admission";
import { Logo } from "@/components/viewer/chrome";
import { downloadIcs } from "@/components/viewer/ticket";
import { useNow } from "@/lib/clock";
import { films, people, screeningById, sessionState } from "@/lib/data";
import { fmtDay, fmtTime, runtime } from "@/lib/format";
import { useStore } from "@/lib/store";

/**
 * Invitation links are bound to the invited account or verified email
 * (FR-03). Token → invite lookup is mocked; the server validates in prod.
 */
const invites: Record<string, { screeningId: string; to: string; state: "valid" | "wrong-account" | "expired" | "full" }> = {
  "friday-film-club": { screeningId: "charade-party", to: "ada.okafor@example.com", state: "valid" },
  "wrong-account": { screeningId: "charade-party", to: "kemi@example.com", state: "wrong-account" },
  expired: { screeningId: "charade-party", to: "ada.okafor@example.com", state: "expired" },
  full: { screeningId: "charade-party", to: "ada.okafor@example.com", state: "full" },
};

const ease = [0.2, 0.8, 0.2, 1] as const;

export function InviteView({ token }: { token: string }) {
  const router = useRouter();
  const now = useNow();
  const email = useStore((s) => s.email);
  const addTicket = useStore((s) => s.addTicket);
  const inv = invites[token] ?? { screeningId: "charade-party", to: email, state: "expired" as const };
  const sc = screeningById(inv.screeningId)!;
  const film = films[sc.filmId];
  const [answer, setAnswer] = useState<"going" | "declined" | null>(null);
  const live = sessionState(sc, now) === "live";
  const host = people.friends[0];
  const blocked = inv.state !== "valid";

  const going = () => {
    addTicket(sc.id, "invite");
    setAnswer("going");
    celebrate();
    toast.success(`You're going · ${host.first} will see your RSVP`);
  };

  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={film.still ?? film.poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" style={{ filter: "blur(2px)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg,#000 20%,rgba(0,0,0,.6))" }} />
      <div className="relative px-5 pt-8 md:px-16 md:pt-10"><Logo size={20} /></div>
      <div className="relative mx-auto flex max-w-[1200px] flex-col items-start gap-10 px-5 py-10 md:flex-row md:px-16 md:py-16">
        <motion.img src={film.poster} alt={`${film.title} poster`} className="w-[180px] rounded-xl md:w-[300px]" style={{ boxShadow: "0 30px 80px rgba(0,0,0,.7)" }} initial={{ opacity: 0, rotate: -4, y: 20 }} animate={{ opacity: 1, rotate: 0, y: 0 }} transition={{ duration: 0.7, ease }} />
        <motion.div className="flex max-w-[620px] flex-1 flex-col gap-5" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}>
          <motion.div variants={fade} className="flex items-center gap-3">
            <Avatar initials={host.initials} tone={host.tone} size={48} />
            <span className="text-[15px]"><b>{host.name}</b> invited you to a private screening</span>
          </motion.div>
          <motion.h1 variants={fade} className="display text-[40px] md:text-[56px]">{film.title}</motion.h1>
          <motion.div variants={fade} className="flex flex-wrap items-center gap-4 text-[14px] text-ink-muted">
            <span className="inline-flex items-center gap-1.5"><Calendar className="sp-icon" style={{ width: 16, height: 16 }} />{live ? "Tonight" : fmtDay(sc.startsAt)}</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="sp-icon" style={{ width: 16, height: 16 }} />{fmtTime(sc.startsAt)} WAT</span>
            <span>{film.year} · {runtime(film.runtime)} · {film.rating} · CC</span>
          </motion.div>
          <motion.p variants={fade} className="m-0 text-[16px] italic leading-[25px] text-[#d6d6d6]">&ldquo;Friday film club. Voice is on, cameras optional. We start on time!&rdquo;</motion.p>
          <motion.div variants={fade} className="flex items-center gap-3">
            <Avatars people={people.friends.slice(1, 4)} />
            <span className="text-[13px] text-ink-muted">Zainab, Ifeoma and Femi are going · 2 haven&apos;t answered</span>
          </motion.div>

          <motion.div variants={fade}>
            <AnimatePresence mode="wait">
              {blocked ? (
                <motion.div key="blocked" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                  {inv.state === "wrong-account" ? (
                    <Alert tone="error" icon={<CircleAlert className="sp-icon" style={{ width: 20, height: 20 }} />} title="Signed in with a different account" text={`This invite was sent to ${inv.to}. Switch account or ask ${host.first} to resend.`} action={<Button size="sm" onClick={() => router.push(`/sign-in?next=/invite/${token}`)}>Switch account</Button>} />
                  ) : inv.state === "expired" ? (
                    <Alert icon={<Hourglass className="sp-icon" style={{ width: 20, height: 20 }} />} title="This invite has expired" text={`The screening has ended or ${host.first} revoked the link.`} action={<Button size="sm" onClick={() => router.push("/")}>Browse screenings</Button>} />
                  ) : (
                    <Alert icon={<Users className="sp-icon" style={{ width: 20, height: 20 }} />} title="The room is full" text={`All 10 guest places are taken. ${host.first} can free one up.`} action={<Button size="sm" onClick={() => toast(`We let ${host.first} know you'd like a place`)}>Ask {host.first}</Button>} />
                  )}
                </motion.div>
              ) : answer === "going" ? (
                <motion.div key="going" className="flex flex-wrap gap-2.5" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                  <Button variant="primary" size="lg" onClick={() => router.push(live ? `/rooms/${sc.id}` : `/screenings/${sc.id}/lobby`)}>{live ? "Join the room now" : "Go to the lobby"}</Button>
                  <Button size="lg" onClick={() => setAnswer(null)}>Change RSVP</Button>
                </motion.div>
              ) : answer === "declined" ? (
                <motion.div key="declined" className="flex items-center gap-3" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <span className="text-ink-muted">We told {host.first} you can&apos;t make it.</span>
                  <Button size="sm" onClick={() => setAnswer(null)}>Change RSVP</Button>
                </motion.div>
              ) : (
                <motion.div key="ask" className="flex flex-wrap gap-2.5" exit={{ opacity: 0 }}>
                  <Button variant="primary" size="lg" onClick={going}>I&apos;m going</Button>
                  <Button size="lg" onClick={() => { setAnswer("declined"); toast(`${host.first} will see you can't make it`); }}>Can&apos;t make it</Button>
                  <Button variant="ghost" size="lg" onClick={() => downloadIcs(sc)}><CalendarPlus className="sp-icon" />Add to calendar</Button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {!blocked && (
            <motion.div variants={fade}>
              <Alert icon={<Info className="sp-icon" style={{ width: 20, height: 20 }} />} tone="info" title={`This invite is for ${inv.to}`} text={`You're signed in as ${people.me.name}. ${host.first}'s plan covers your seat. The link expires after the screening.`} />
            </motion.div>
          )}
        </motion.div>
      </div>
    </main>
  );
}

function Alert({ icon, title, text, tone, action }: { icon: React.ReactNode; title: string; text: string; tone?: "error" | "info"; action?: React.ReactNode }) {
  return (
    <div className={`sp-alert ${tone ? `sp-alert--${tone}` : ""}`} style={{ maxWidth: "none", alignItems: "center" }}>
      {icon}
      <div className="flex-1">
        <div className="sp-alert__title">{title}</div>
        <div className="sp-alert__text">{text}</div>
      </div>
      {action}
    </div>
  );
}

const fade = { h: { opacity: 0, y: 14 }, s: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } };
