"use client";

import { CalendarDays, SlidersHorizontal } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { Popover } from "radix-ui";
import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Badge, Chip, Countdown, Panel, Segmented, Toggle } from "@/components/ui/primitives";
import { useAdmissionAction } from "@/components/viewer/admission";
import { PosterCard, screeningBadge } from "@/components/viewer/cards";
import { useNow } from "@/lib/clock";
import { films, LOBBY_MS, screenings, sessionState, type Screening } from "@/lib/data";
import { dayKey, fmtDay, fmtDayNum, fmtTime, fmtWeekday, runtime } from "@/lib/format";
import { useStore } from "@/lib/store";

type Adm = "all" | "free" | "ticket" | "plan" | "events";
const ease = [0.2, 0.8, 0.2, 1] as const;

export function ScheduleView() {
  const now = useNow();
  const [view, setView] = useState<"posters" | "list" | "calendar">("list");
  const [day, setDay] = useState(dayKey(now));
  const [adm, setAdm] = useState<Adm>("all");
  const [captionsOnly, setCaptionsOnly] = useState(false);
  const [liveScore, setLiveScore] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const plan = useStore((s) => s.plan);
  const tickets = useStore((s) => s.tickets);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => now + i * 86400_000), [now]);
  const pub = screenings.filter((s) => s.admission !== "private" && sessionState(s, now) !== "ended");
  // Late-night screenings after midnight belong to the evening's programme
  const progDay = (s: Screening) => dayKey(s.startsAt - 5 * 3600_000);
  const today = dayKey(now - 5 * 3600_000);
  const filtered = pub
    .filter((s) => (day === dayKey(now) ? progDay(s) === today : progDay(s) === day))
    .filter((s) => adm === "all" || (adm === "events" ? s.admission === "event" : s.admission === adm))
    .filter((s) => !liveScore || s.liveScore)
    .sort((a, b) => a.startsAt - b.startsAt);
  const visible = expanded ? filtered : filtered.slice(0, 6);
  const hasOn = (k: string) => pub.some((s) => progDay(s) === (k === dayKey(now) ? today : k));
  const mine = tickets
    .map((t) => screenings.find((s) => s.id === t.screeningId))
    .filter((s): s is Screening => !!s && sessionState(s, now) !== "ended" && sessionState(s, now) !== "live")
    .sort((a, b) => a.startsAt - b.startsAt)[0];

  return (
    <main className="page" style={{ paddingTop: 104 }}>
      <div className="flex flex-col gap-7">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-2">
            <span style={{ font: "700 11px var(--font-sans)", letterSpacing: ".16em", textTransform: "uppercase", color: "var(--marquee)" }}>Times in WAT · Lagos</span>
            <h1 className="display text-[34px] md:text-[43px]">Schedule</h1>
          </div>
          <Segmented label="View" value={view} onChange={setView} options={[{ value: "posters", label: "Posters" }, { value: "list", label: "List" }, { value: "calendar", label: "Calendar" }]} />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="sp-datestrip no-scrollbar max-w-full overflow-x-auto" role="tablist" aria-label="Day">
            {days.map((d, i) => {
              const k = dayKey(d);
              const on = k === day;
              return (
                <motion.button key={k} type="button" role="tab" aria-selected={on} onClick={() => setDay(k)} whileTap={{ scale: 0.94 }} className={`sp-date ${on ? "is-active" : ""}`} style={{ flex: "none" }}>
                  <small>{i === 0 ? "Today" : fmtWeekday(d)}</small>
                  <b>{fmtDayNum(d)}</b>
                  {hasOn(k) && <i />}
                </motion.button>
              );
            })}
            <Popover.Root>
              <Popover.Trigger asChild>
                <button type="button" className="sp-btn sp-btn--icon" aria-label="Pick a date" style={{ alignSelf: "center", flex: "none" }}>
                  <CalendarDays className="sp-icon" />
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content sideOffset={8} className="sp-menu" style={{ zIndex: 70, padding: 12, width: 260 }}>
                  <span className="eyebrow" style={{ padding: "4px 4px 8px" }}>Next two weeks</span>
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: 14 }, (_, i) => now + i * 86400_000).map((d) => (
                      <Popover.Close key={d} asChild>
                        <button type="button" onClick={() => setDay(dayKey(d))} style={{ height: 32, borderRadius: 4, border: 0, background: dayKey(d) === day ? "var(--ink)" : "transparent", color: dayKey(d) === day ? "#000" : "var(--ink)", font: "600 13px var(--font-sans)", cursor: "pointer" }}>
                          {fmtDayNum(d)}
                        </button>
                      </Popover.Close>
                    ))}
                  </div>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
          <span className="flex-1" />
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All admission"],
                ["free", "Free"],
                ["ticket", "Ticketed"],
                ["plan", "In my plan"],
              ] as [Adm, string][]
            ).map(([k, l]) => (
              <Chip key={k} active={adm === k} onClick={() => setAdm(k)}>
                {l}
              </Chip>
            ))}
            <ButtonLink href="/search?q=events" size="sm" variant="ghost" className="sp-chip" style={{ height: 36 }}>
              Live events
            </ButtonLink>
            <Popover.Root>
              <Popover.Trigger asChild>
                <button type="button" className="sp-chip">
                  <SlidersHorizontal className="sp-icon" style={{ width: 16, height: 16 }} />
                  More filters
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content align="end" sideOffset={8} className="sp-menu" style={{ zIndex: 70, padding: 16, gap: 14, width: 280 }}>
                  <label className="flex items-center justify-between gap-3 text-[14px]">
                    Captions available
                    <Toggle checked={captionsOnly} onChange={setCaptionsOnly} label="Captions available" />
                  </label>
                  <label className="flex items-center justify-between gap-3 text-[14px]">
                    Live score only
                    <Toggle checked={liveScore} onChange={setLiveScore} label="Live score only" />
                  </label>
                  <span className="sp-hint">Every screening on Space has English captions.</span>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </div>

        <div className="flex flex-col items-start gap-8 lg:flex-row">
          <section className="flex w-full min-w-0 flex-1 flex-col gap-2.5" aria-live="polite">
            <div className="flex justify-between text-[13px] text-ink-faint">
              <span>
                <b className="text-ink">{day === dayKey(now) ? `Tonight, ${fmtDay(now)}` : fmtDay(new Date(day + "T12:00:00+01:00").getTime())}</b> · {filtered.length} screenings
              </span>
              <span className="hidem">Sorted by start time</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div key={`${view}-${day}-${adm}-${liveScore}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease }}>
                {filtered.length === 0 ? (
                  <div className="panel flex flex-col items-center gap-3 p-12 text-center">
                    <b>Nothing matches on this day</b>
                    <span className="text-[14px] text-ink-muted">Try another day or clear the admission filter.</span>
                    <Button size="sm" onClick={() => { setAdm("all"); setLiveScore(false); }}>Clear filters</Button>
                  </div>
                ) : view === "list" ? (
                  <LayoutGroup>
                    <div className="flex flex-col gap-2.5">
                      {visible.map((s, k) => (
                        <motion.div key={s.id} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.04, ease }}>
                          <ScheduleRow sc={s} />
                        </motion.div>
                      ))}
                    </div>
                  </LayoutGroup>
                ) : view === "posters" ? (
                  <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))" }}>
                    {visible.map((s) => (
                      <PosterCard key={s.id} sc={s} />
                    ))}
                  </div>
                ) : (
                  <Timeline items={filtered} />
                )}
              </motion.div>
            </AnimatePresence>

            {!expanded && filtered.length > 6 && view !== "calendar" && (
              <div className="flex justify-center pt-2.5">
                <Button onClick={() => setExpanded(true)}>Show {filtered.length - 6} more after {fmtTime(filtered[5].startsAt)}</Button>
              </div>
            )}
          </section>

          <aside className="flex w-full flex-col gap-4 lg:w-[340px]">
            {mine && <YourTonight sc={mine} />}
            <Panel title="How admission works">
              <div className="flex flex-col gap-2.5 text-[13px] leading-[19px] text-ink-muted">
                <span><Badge tone="free">Free</Badge> RSVP holds a seat. No payment.</span>
                <span><Badge tone="premium">₦</Badge> Buy a ticket for one screening.</span>
                <span><Badge tone="members">{plan === "premiere" ? "In your plan" : "Premiere"}</Badge> Included with Premiere.</span>
                <span><Badge tone="soldout">Sold out</Badge> Join the waitlist; we&apos;ll email you.</span>
              </div>
            </Panel>
          </aside>
        </div>
      </div>
    </main>
  );
}

function ScheduleRow({ sc }: { sc: Screening }) {
  const film = films[sc.filmId];
  const now = useNow();
  const plan = useStore((s) => s.plan);
  const ticket = useStore((s) => s.tickets.find((t) => t.screeningId === sc.id));
  const action = useAdmissionAction(sc);
  const st = sessionState(sc, now);
  const b = screeningBadge(sc, plan, now, !!ticket);
  const sub = st === "live" ? "Live" : st === "lobby" ? "Lobby open" : sc.startsAt - now < 90 * 60_000 ? `Lobby ${fmtTime(sc.startsAt - LOBBY_MS).replace(" PM", "").replace(" AM", "")}` : dayKey(sc.startsAt) !== dayKey(now) ? fmtWeekday(sc.startsAt) : "";
  const right = ticket ? "✓ You have a seat" : st === "live" ? `${sc.taken} watching` : sc.taken >= sc.capacity ? `${sc.waitlist ?? 0} on the waitlist` : sc.admission === "plan" ? "Included with Premiere" : sc.admission === "ticket" ? `${sc.capacity - sc.taken} of ${sc.capacity} seats left` : `${sc.capacity - sc.taken} seats left`;
  return (
    <motion.div className="sp-screening schedule-row" style={{ maxWidth: "none" }} whileHover={{ borderColor: "#3a3a3a", backgroundColor: "#181818" }}>
      <div className="sp-screening__time">
        <b>{fmtTime(sc.startsAt)}</b>
        <span style={st === "live" ? { color: "var(--live)" } : undefined}>{sub}</span>
      </div>
      <Link href={`/screenings/${sc.id}`} aria-label={`${film.title} details`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={film.poster} alt="" style={{ width: 72, height: 108 }} />
      </Link>
      <div className="sp-screening__info">
        <Link href={`/screenings/${sc.id}`} className="sp-screening__title" style={{ textDecoration: "none", color: "var(--ink)" }}>
          {film.title}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={b.tone}>{b.text}</Badge>
          <span className="sp-poster__sub">
            {runtime(film.runtime)} · {sc.liveScore ? "Live score" : film.genres[0]} · CC
          </span>
        </div>
      </div>
      <span className="hidem text-[13px] text-ink-muted">{right}</span>
      <Button size="sm" variant={action.variant} onClick={action.run} loading={action.busy}>
        {action.short === "Upgrade" ? "Reserve with Premiere" : action.short}
      </Button>
    </motion.div>
  );
}

function YourTonight({ sc }: { sc: Screening }) {
  const film = films[sc.filmId];
  const now = useNow();
  const lobbyAt = sc.startsAt - LOBBY_MS;
  const open = now >= lobbyAt;
  return (
    <Panel title="Your tonight">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={film.poster} alt="" style={{ width: 48, height: 72, objectFit: "cover", borderRadius: 4 }} />
        <div className="flex flex-col gap-0.5">
          <b>{film.title}</b>
          <span className="text-[13px] text-ink-muted">{open ? "Lobby is open" : `Lobby opens ${fmtTime(lobbyAt)}`}</span>
        </div>
      </div>
      <Countdown ms={(open ? sc.startsAt : lobbyAt) - now} size={40} hours={!open} />
      <ButtonLink href={`/screenings/${sc.id}/lobby`} variant={open ? "primary" : "secondary"}>
        {open ? "Enter the lobby" : "Open lobby when it's ready"}
      </ButtonLink>
    </Panel>
  );
}

function Timeline({ items }: { items: Screening[] }) {
  const start = Math.min(...items.map((s) => s.startsAt));
  const end = Math.max(...items.map((s) => s.startsAt + films[s.filmId].runtime * 60_000));
  const span = end - start;
  const hours = Math.ceil(span / 3600_000) + 1;
  const now = useNow();
  return (
    <div className="panel overflow-x-auto p-5">
      <div style={{ position: "relative", minWidth: 760 }}>
        <div className="flex" style={{ marginLeft: 0 }}>
          {Array.from({ length: hours }).map((_, i) => (
            <span key={i} className="text-[11px] text-ink-faint" style={{ width: `${100 / hours}%`, borderLeft: "1px solid var(--line)", paddingLeft: 6 }}>
              {fmtTime(start - (start % 3600_000) + i * 3600_000)}
            </span>
          ))}
        </div>
        <div className="mt-3 flex flex-col gap-2">
          {items.map((s, k) => {
            const f = films[s.filmId];
            const left = ((s.startsAt - (start - (start % 3600_000))) / (hours * 3600_000)) * 100;
            const width = ((f.runtime * 60_000) / (hours * 3600_000)) * 100;
            const live = sessionState(s, now) === "live";
            return (
              <div key={s.id} style={{ position: "relative", height: 40 }}>
                <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: k * 0.05, duration: 0.5, ease }} style={{ originX: 0, position: "absolute", left: `${left}%`, width: `${width}%`, top: 0, bottom: 0 }}>
                  <Link href={`/screenings/${s.id}`} className="flex h-full items-center gap-2 overflow-hidden rounded px-3 text-[13px] font-semibold no-underline" style={{ background: live ? "var(--velvet-soft)" : "var(--surface-300)", boxShadow: `inset 3px 0 0 ${live ? "var(--velvet)" : "var(--marquee)"}`, color: "var(--ink)", whiteSpace: "nowrap" }}>
                    {f.title}
                    <span className="text-ink-faint">{fmtTime(s.startsAt)}</span>
                  </Link>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
