"use client";

import { Info, Play } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Badge, Rating } from "@/components/ui/primitives";
import { useNow } from "@/lib/clock";
import { films, screeningById, sessionState } from "@/lib/data";
import { fmtTime, relativeDay, runtime, timecode } from "@/lib/format";

const slides = ["metropolis-live", "nosferatu-live", "charade-tonight", "notld-midnight"];
const SLIDE_MS = 9000;
const ease = [0.2, 0.8, 0.2, 1] as const;

export function Hero() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const now = useNow();
  const next = useCallback((d = 1) => setI((x) => (x + d + slides.length) % slides.length), []);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => next(), SLIDE_MS);
    return () => clearTimeout(t);
  }, [i, paused, next]);

  const sc = screeningById(slides[i])!;
  const film = films[sc.filmId];
  const st = sessionState(sc, now);
  const live = st === "live";
  const elapsed = now - sc.startsAt;
  const h = timecode(elapsed).split(":");
  const joinAt = `${Number(h[0])}:${h[1]}`;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured screenings"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative h-[540px] overflow-hidden bg-black md:h-[720px]"
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={film.id}
          className="absolute inset-0"
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ opacity: { duration: 0.9 }, scale: { duration: SLIDE_MS / 1000 + 1, ease: "linear" } }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.12}
          onDragEnd={(_, info) => {
            if (info.offset.x < -60) next(1);
            else if (info.offset.x > 60) next(-1);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={film.still} alt={`${film.title}, film still`} className="hidem absolute inset-0 h-full w-full object-cover" draggable={false} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={film.poster} alt={`${film.title} poster`} className="showm absolute inset-0 h-full w-full object-cover" draggable={false} />
        </motion.div>
      </AnimatePresence>

      <div className="hidem pointer-events-none absolute inset-0" style={{ background: "linear-gradient(90deg,rgba(0,0,0,.92) 0%,rgba(0,0,0,.55) 40%,rgba(0,0,0,0) 70%)" }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[280px]" style={{ background: "linear-gradient(0deg,#000 5%,rgba(0,0,0,0))" }} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[130px]" style={{ background: "linear-gradient(180deg,rgba(0,0,0,.8),rgba(0,0,0,0))" }} />

      <AnimatePresence mode="wait">
        <motion.div
          key={film.id}
          className="absolute inset-x-4 bottom-5 z-[2] flex flex-col items-center gap-3 text-center md:inset-x-auto md:bottom-[150px] md:left-12 md:max-w-[600px] md:items-start md:gap-4 md:text-left"
          initial="hide"
          animate="show"
          exit="out"
          variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } }, out: { opacity: 0, y: -8, transition: { duration: 0.25 } } }}
        >
          <motion.div variants={item} className="flex items-center gap-2">
            {live ? <Badge tone="live">Live now{` · ${sc.taken} watching`}</Badge> : <Badge tone="onart">{relativeDay(sc.startsAt, now)} · {fmtTime(sc.startsAt)}</Badge>}
            {film.score && <Badge tone="onart" className="hidem">{film.score}</Badge>}
            {sc.liveScore && !film.score && <Badge tone="onart" className="hidem">Live score</Badge>}
          </motion.div>
          <motion.h1 variants={item} className="m-0 text-[43px] md:text-[84px]" style={{ fontFamily: "var(--font-display)", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-.025em", textShadow: "0 4px 30px rgba(0,0,0,.5)" }}>
            {film.title}
          </motion.h1>
          <motion.div variants={item} className="flex flex-wrap items-center justify-center gap-2.5 text-[12px] font-semibold text-[#d6d6d6] md:text-[14px]">
            <span>{film.year}</span>
            <Dot />
            <Rating>{film.rating}</Rating>
            <Dot />
            <span>{runtime(film.runtime)}</span>
            <Dot />
            <span>{film.genres.join(", ")}</span>
            <span className="hidem contents">
              <Dot />
              <span>Dir. {film.director}</span>
            </span>
          </motion.div>
          <motion.p variants={item} className="hidem m-0 max-w-[540px] text-[17px] leading-[26px] text-[#d6d6d6]">
            {film.synopsis}
          </motion.p>
          <motion.div variants={item} className="mt-1.5 flex w-full items-center gap-3 md:w-auto">
            {live ? (
              <ButtonLink variant="light" size="lg" href={`/screenings/${sc.id}/watch`} className="flex-1 md:flex-none" style={{ padding: "0 30px" }}>
                <Play className="sp-icon" style={{ width: 22, height: 22, fill: "#000", stroke: "#000" }} />
                Join at {joinAt}
              </ButtonLink>
            ) : (
              <ButtonLink variant="light" size="lg" href={`/screenings/${sc.id}`} className="flex-1 md:flex-none" style={{ padding: "0 30px" }}>
                <Play className="sp-icon" style={{ width: 22, height: 22, fill: "#000", stroke: "#000" }} />
                Reserve seat
              </ButtonLink>
            )}
            <ButtonLink size="lg" href={`/screenings/${sc.id}`} className="flex-1 md:flex-none" style={{ padding: "0 26px" }}>
              <Info className="sp-icon" style={{ width: 22, height: 22 }} />
              More info
            </ButtonLink>
            <span className="hidem ml-1.5 text-[13px] text-ink-muted">{live ? `${sc.taken} watching · ${sc.note ?? sc.label}` : `${sc.capacity - sc.taken} seats left`}</span>
          </motion.div>
          <div className="showm mt-1 flex gap-1.5" aria-hidden>
            {slides.map((s, k) => (
              <motion.span key={s} animate={{ width: k === i ? 18 : 6, background: k === i ? "#f5f5f1" : "#4a4a4a" }} style={{ height: 4, borderRadius: 2 }} />
            ))}
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="hidem absolute bottom-14 right-12 z-[2] flex flex-col items-end gap-2.5">
        <div className="sp-thumbs" role="tablist" aria-label="Choose a featured screening">
          {slides.map((id, k) => {
            const f = films[screeningById(id)!.filmId];
            const on = k === i;
            return (
              <motion.button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={on ? `${f.title}, showing` : `Show ${f.title}`}
                onClick={() => setI(k)}
                className="sp-thumb"
                style={{ border: 0, padding: 0, cursor: "pointer", outlineColor: on ? "var(--ink)" : "transparent" }}
                animate={{ opacity: on ? 1 : 0.55 }}
                whileHover={{ opacity: 1, y: -3 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.still} alt="" />
                {on && (
                  <motion.span
                    key={`${id}-${paused}`}
                    style={{ position: "absolute", left: 0, bottom: 0, height: 3, background: "var(--marquee)" }}
                    initial={{ width: "0%" }}
                    animate={{ width: paused ? "40%" : "100%" }}
                    transition={{ duration: paused ? 0.3 : SLIDE_MS / 1000, ease: "linear" }}
                  />
                )}
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const item = { hide: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease } } };

function Dot() {
  return <span style={{ color: "#6b6b6b" }}>•</span>;
}
