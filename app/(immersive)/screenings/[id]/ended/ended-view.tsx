"use client";

import { Check, Star } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatars, Chip } from "@/components/ui/primitives";
import { screeningBadge } from "@/components/viewer/cards";
import { Logo } from "@/components/viewer/chrome";
import { useNow } from "@/lib/clock";
import { films, people, screeningById, screenings, sessionState } from "@/lib/data";
import { duration, fmtTime } from "@/lib/format";
import { useStore } from "@/lib/store";

const issues = ["Picture quality", "Sound", "Out of sync", "Chat behaviour", "Captions"];
const ease = [0.2, 0.8, 0.2, 1] as const;

export function EndedView({ id }: { id: string }) {
  const sc = screeningById(id);
  if (!sc) notFound();
  const film = films[sc.filmId];
  const now = useNow();
  const plan = useStore((s) => s.plan);
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [picked, setPicked] = useState<string[]>(["Sound"]);
  const [sent, setSent] = useState(false);
  const next = screenings.filter((s) => s.admission !== "private" && s.startsAt > now && sessionState(s, now) !== "ended").sort((a, b) => a.startsAt - b.startsAt);
  const [first, ...rest] = next;

  return (
    <main className="relative min-h-screen overflow-hidden">
      { }
      <motion.img src={film.still ?? film.poster} alt="" className="absolute inset-0 h-full w-full object-cover" initial={{ opacity: 0.6, scale: 1.1 }} animate={{ opacity: 0.22, scale: 1 }} transition={{ duration: 3, ease }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg,#000 30%,rgba(0,0,0,.6))" }} />
      <div className="relative px-4 pt-6 md:px-16 md:pt-10"><Logo size={18} /></div>
      <div className="relative mx-auto flex max-w-[1300px] flex-col gap-12 px-4 py-10 md:flex-row md:px-16 md:py-14">
        <div className="flex max-w-[620px] flex-1 flex-col gap-6">
          <span className="eyebrow">{film.title} · {fmtTime(sc.startsAt)} screening</span>
          <motion.h1 className="display text-[64px] md:text-[96px]" initial={{ opacity: 0, letterSpacing: "0.2em" }} animate={{ opacity: 1, letterSpacing: "-0.025em" }} transition={{ duration: 1.4, ease }}>
            The End
          </motion.h1>
          <p className="m-0 text-[17px] leading-[26px] text-[#d6d6d6]">
            You watched with <b>{sc.taken} people</b>, including Zainab and Tolu. The room and chat are closed now that the film has ended.
          </p>
          <div className="flex items-center gap-3">
            <Avatars people={people.friends.slice(1, 3).reverse()} more={sc.taken - 2} />
            <span className="text-[13px] text-ink-muted">412 reactions · 1,208 messages</span>
          </div>

          <div className="panel flex flex-col gap-4 p-6">
            <AnimatePresence mode="wait">
              {sent ? (
                <motion.div key="thanks" className="flex items-center gap-3" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
                  <span className="grid h-10 w-10 place-items-center rounded-full" style={{ background: "var(--success)", color: "#000" }}><Check className="sp-icon" /></span>
                  <div className="flex flex-col"><b>Thanks for the feedback</b><span className="text-[13px] text-ink-muted">It goes straight to the programming team.</span></div>
                </motion.div>
              ) : (
                <motion.div key="form" className="flex flex-col gap-4" exit={{ opacity: 0 }}>
                  <b>How was tonight&apos;s screening?</b>
                  <div className="flex gap-2" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
                    {[1, 2, 3, 4, 5].map((n) => {
                      const on = n <= (hover || stars);
                      return (
                        <motion.button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} className="sp-round" style={{ width: 48, height: 48, borderColor: on ? "var(--marquee)" : undefined, color: on ? "var(--marquee)" : undefined }} onMouseEnter={() => setHover(n)} onClick={() => setStars(n)} whileTap={{ scale: 0.85 }} animate={{ scale: stars === n ? [1, 1.25, 1] : 1 }} transition={{ type: "tween", duration: 0.35, ease: "easeOut" }}>
                          <Star className="sp-icon" style={{ fill: on ? "currentColor" : "none" }} />
                        </motion.button>
                      );
                    })}
                  </div>
                  <AnimatePresence>
                    {(
                      <motion.div className="flex flex-col gap-3 overflow-hidden" initial={false} animate={{ height: "auto", opacity: 1 }}>
                        <span className="text-[13px] text-ink-muted">{stars >= 4 ? "What did you love?" : "Anything get in the way?"}</span>
                        <div className="flex flex-wrap gap-2">
                          {issues.map((i) => (
                            <Chip key={i} active={picked.includes(i)} onClick={() => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}>{i}</Chip>
                          ))}
                        </div>
                        <textarea className="sp-textarea" placeholder="Tell us more (optional)" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div className="flex gap-2.5">
                    <Button variant="primary" disabled={!stars} onClick={() => setSent(true)}>Send feedback</Button>
                    <ButtonLink href="/" variant="ghost">Skip</ButtonLink>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {first && (
          <motion.div className="flex w-full flex-col gap-4 md:w-[440px]" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, duration: 0.6, ease }}>
            <span className="eyebrow">Up next tonight</span>
            <Link href={`/screenings/${first.id}`} className="relative block overflow-hidden rounded-xl" style={{ aspectRatio: "4/5", maxHeight: 420 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={films[first.filmId].poster} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0" style={{ background: "linear-gradient(0deg,rgba(0,0,0,.95),rgba(0,0,0,0) 55%)" }} />
              <div className="absolute inset-x-5 bottom-5 flex flex-col gap-2">
                <span style={{ font: "700 28px var(--font-display)", letterSpacing: "-.02em" }}>{films[first.filmId].title}</span>
                <span className="text-[13px] text-ink-muted">Starts {fmtTime(first.startsAt)} · in {duration(first.startsAt - now)} · {screeningBadge(first, plan, now).text}</span>
                <span className="sp-btn sp-btn--light sp-btn--sm self-start">{first.admission === "free" ? "RSVP" : "Reserve"}</span>
              </div>
            </Link>
            <div className="grid grid-cols-3 gap-3">
              {rest.slice(0, 3).map((s) => (
                <Link key={s.id} className="sp-pcard" style={{ width: "auto" }} href={`/screenings/${s.id}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <div className="sp-pcard__art"><img src={films[s.filmId].poster} alt="" /></div>
                  <span className="sp-pcard__title">{films[s.filmId].title}</span>
                  <span className="sp-pcard__meta">{fmtTime(s.startsAt)} · {screeningBadge(s, plan, now).text}</span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </main>
  );
}
