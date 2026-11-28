"use client";

import clsx from "clsx";
import { Bell, BellRing, Check, ChevronLeft, ChevronRight, Play, Plus } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { HoverCard } from "radix-ui";
import { useRef } from "react";
import { toast } from "sonner";
import { Badge, Rating, type BadgeTone } from "@/components/ui/primitives";
import { RoundButton } from "@/components/ui/button";
import { useNow } from "@/lib/clock";
import { films, sessionState, type Film, type Screening } from "@/lib/data";
import { duration, fmtTime, naira, relativeDay, runtime } from "@/lib/format";
import { useStore, type PlanId } from "@/lib/store";

/** The badge a screening shows on art, given who's looking */
export function screeningBadge(sc: Screening, plan: PlanId, now: number, hasTicket = false): { tone: BadgeTone; text: string } {
  const st = sessionState(sc, now);
  if (st === "live") return { tone: "live", text: "Live now" };
  if (hasTicket) return { tone: "free", text: "Reserved" };
  if (sc.taken >= sc.capacity) return { tone: "soldout", text: "Sold out" };
  if (sc.label === "Leaving soon") return { tone: "leaving", text: "Leaving soon" };
  switch (sc.admission) {
    case "free":
      return { tone: "free", text: "Free" };
    case "plan":
      return { tone: "members", text: plan === "premiere" ? "In your plan" : "Premiere" };
    case "private":
      return { tone: "private", text: "Private" };
    case "event":
      return { tone: "premium", text: "Live event" };
    default:
      if (sc.liveScore) return { tone: "premium", text: "Live score" };
      return { tone: "premium", text: plan === "premiere" ? "In your plan" : naira(sc.price ?? 0) };
  }
}

export const screeningHref = (sc: Screening) => `/screenings/${sc.id}`;

const ease = [0.2, 0.8, 0.2, 1] as const;

/** Portrait poster card with a hover preview on pointer devices */
export function PosterCard({ sc, showTime = true, meta, width }: { sc: Screening; showTime?: boolean; meta?: string; width?: number }) {
  const film = films[sc.filmId];
  const now = useNow();
  const plan = useStore((s) => s.plan);
  const hasTicket = useStore((s) => s.tickets.some((t) => t.screeningId === sc.id));
  const b = screeningBadge(sc, plan, now, hasTicket);
  const st = sessionState(sc, now);
  const card = (
    <Link className="sp-pcard" href={screeningHref(sc)} style={width ? { width } : undefined} aria-label={`${film.title}, ${relativeDay(sc.startsAt, now)} ${fmtTime(sc.startsAt)}`}>
      <div className="sp-pcard__art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={film.poster} alt="" loading="lazy" />
        <div className="sp-pcard__tag">
          <Badge tone={b.tone}>{b.text}</Badge>
        </div>
        {showTime && st !== "live" && <div className="sp-pcard__time">{fmtTime(sc.startsAt)}</div>}
      </div>
      <span className="sp-pcard__title">{film.title}</span>
      <span className="sp-pcard__meta">{meta ?? `${film.year} · ${film.genres.join(", ")}`}</span>
    </Link>
  );
  return <Preview sc={sc}>{card}</Preview>;
}

/** Radix HoverCard that expands into the design's "hover card" */
export function Preview({ sc, children }: { sc: Screening; children: React.ReactNode }) {
  const film = films[sc.filmId];
  const now = useNow();
  const plan = useStore((s) => s.plan);
  const inList = useStore((s) => s.myList.includes(film.id));
  const reminded = useStore((s) => s.reminders.includes(sc.id));
  const toggleList = useStore((s) => s.toggleList);
  const toggleReminder = useStore((s) => s.toggleReminder);
  const b = screeningBadge(sc, plan, now);
  const live = sessionState(sc, now) === "live";
  return (
    <HoverCard.Root openDelay={550} closeDelay={80}>
      <HoverCard.Trigger asChild>{children}</HoverCard.Trigger>
      <HoverCard.Portal>
        <HoverCard.Content side="top" align="center" sideOffset={-260} avoidCollisions collisionPadding={16} style={{ zIndex: 50 }} className="hidem">
          <motion.div className="sp-tile-card" initial={{ opacity: 0, scale: 0.85, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.28, ease }}>
            <div className="sp-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={film.still ?? film.poster} alt="" style={film.still ? undefined : { objectPosition: "50% 30%" }} />
              <div className="sp-tile__tag">
                <Badge tone={b.tone}>{b.text}</Badge>
              </div>
              <span className="sp-tile__title">{film.title}</span>
            </div>
            <div className="sp-tile-card__body">
              <div className="sp-tile-card__actions">
                <Link href={live ? `/screenings/${sc.id}/watch` : screeningHref(sc)} className="sp-round sp-round--fill" aria-label={live ? "Join now" : "Reserve"}>
                  <Play className="sp-icon" style={{ fill: "#000", stroke: "#000" }} />
                </Link>
                <RoundButton label={inList ? "Remove from my list" : "Add to my list"} active={inList} onClick={() => { toggleList(film.id); toast(inList ? "Removed from My list" : "Added to My list"); }}>
                  {inList ? <Check className="sp-icon" /> : <Plus className="sp-icon" />}
                </RoundButton>
                {!live && (
                  <RoundButton label={reminded ? "Cancel reminder" : "Remind me"} active={reminded} onClick={() => { toggleReminder(sc.id); toast(reminded ? "Reminder off" : `We'll remind you before ${fmtTime(sc.startsAt)}`); }}>
                    {reminded ? <BellRing className="sp-icon" /> : <Bell className="sp-icon" />}
                  </RoundButton>
                )}
                <span style={{ flex: 1 }} />
                <span className="sp-match">{live ? "On now" : `${relativeDay(sc.startsAt, now)} ${fmtTime(sc.startsAt)}`}</span>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: "var(--ink-muted)" }}>
                <Rating>{film.rating}</Rating>
                <span>{runtime(film.runtime)}</span>
                <Rating>CC</Rating>
              </div>
              <div className="sp-genres">
                {film.genres.map((g) => (
                  <span key={g}>{g}</span>
                ))}
              </div>
            </div>
          </motion.div>
        </HoverCard.Content>
      </HoverCard.Portal>
    </HoverCard.Root>
  );
}

/** Landscape "On now" card with a live progress rail */
export function OnNowCard({ sc, width }: { sc: Screening; width?: number }) {
  const film = films[sc.filmId];
  const now = useNow();
  const total = film.runtime * 60_000;
  const elapsed = Math.max(0, now - sc.startsAt);
  const pct = Math.min(100, (elapsed / total) * 100);
  const title = film.title + (sc.liveScore ? " · live score" : sc.admission === "private" ? " · watch party" : "");
  return (
    <Link className="sp-onnow" href={sc.admission === "private" ? `/rooms/${sc.id}` : `/screenings/${sc.id}/watch`} style={width ? { width } : undefined}>
      <motion.div className="sp-onnow__art" whileHover={{ scale: 1.03 }} transition={{ duration: 0.25 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={film.still ?? film.poster} alt="" />
        <div className="sp-tile__tag">
          <Badge tone="live">Live</Badge>
        </div>
        <div className="sp-tile__progress">
          <motion.span initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease }} />
        </div>
      </motion.div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <span className="sp-pcard__title" style={{ fontSize: 15 }}>{title}</span>
        <span className="sp-onnow__left">
          On now • {duration(total - elapsed)} left · {sc.taken} watching
        </span>
      </div>
    </Link>
  );
}

export function RankCard({ n, film, href, size = 150 }: { n: number; film: Film; href: string; size?: number }) {
  return (
    <Link href={href} aria-label={`Number ${n}: ${film.title}`} style={{ display: "flex", alignItems: "flex-end", textDecoration: "none", color: "var(--ink)" }} className="group">
      <motion.span aria-hidden initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: n * 0.05, ease }} style={{ font: `700 ${size * 0.8}px/1.08 var(--font-display)`, color: "#000", WebkitTextStroke: `${size > 120 ? 3 : 2}px #5c5c5c`, marginRight: -size * 0.12, letterSpacing: "-.02em" }} className="transition-[-webkit-text-stroke-color] group-hover:[-webkit-text-stroke-color:var(--marquee)]">
        {n}
      </motion.span>
      <motion.div className="sp-pcard__art" style={{ width: size, position: "relative", zIndex: 1, boxShadow: "-10px 0 20px rgba(0,0,0,.7)" }} whileHover={{ scale: 1.05, y: -4 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={film.poster} alt="" loading="lazy" />
      </motion.div>
    </Link>
  );
}

export function CollectionTile({ title, sub, bg, href }: { title: string; sub: string; bg: string; href: string }) {
  return (
    <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }} style={{ flex: "0 0 auto" }}>
      <Link className="sp-coll" href={href} style={{ background: bg }}>
        <b>{title}</b>
        <span>{sub}</span>
      </Link>
    </motion.div>
  );
}

/** Horizontal row with arrow paging on desktop and native swipe on touch */
export function Lane({ children, gap = 16, className, label }: { children: React.ReactNode; gap?: number; className?: string; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const page = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * (ref.current.clientWidth - 160), behavior: "smooth" });
  return (
    <div style={{ position: "relative" }} className="group/lane">
      <div ref={ref} className={clsx("lane", className)} style={{ gap, paddingTop: 8, paddingBottom: 12 }} role="list" aria-label={label}>
        {children}
      </div>
      {(
        [
          [-1, "left", ChevronLeft],
          [1, "right", ChevronRight],
        ] as const
      ).map(([dir, side, Icon]) => (
        <button
          key={side}
          type="button"
          aria-label={dir < 0 ? "Scroll back" : "Scroll forward"}
          onClick={() => page(dir)}
          className="hidem opacity-0 transition-opacity duration-200 group-hover/lane:opacity-100 focus-visible:opacity-100"
          style={{ position: "absolute", top: 8, bottom: 12, [side]: 0, width: 44, border: 0, cursor: "pointer", color: "var(--ink)", background: `linear-gradient(${dir < 0 ? 90 : 270}deg, rgba(0,0,0,.85), rgba(0,0,0,0))`, display: "grid", placeItems: "center", zIndex: 3 }}
        >
          <Icon className="sp-icon" style={{ width: 28, height: 28 }} />
        </button>
      ))}
    </div>
  );
}

export function RowHeader({ title, href, linkLabel = "View all ›", children }: { title: React.ReactNode; href?: string; linkLabel?: string; children?: React.ReactNode }) {
  return (
    <div className="rowh">
      <h2>
        {title}
        {children}
      </h2>
      {href && <Link href={href}>{linkLabel}</Link>}
    </div>
  );
}
