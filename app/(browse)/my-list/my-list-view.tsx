"use client";

import { Bell, BellRing, Heart, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge, Empty, Field, Panel, Segmented, Toggle } from "@/components/ui/primitives";
import { useAdmissionAction } from "@/components/viewer/admission";
import { screeningBadge } from "@/components/viewer/cards";
import { useNow } from "@/lib/clock";
import { filmList, films, screenings, sessionState, type Film, type Screening } from "@/lib/data";
import { fmtDay, fmtTime, relativeDay } from "@/lib/format";
import { useHydrated, useStore } from "@/lib/store";

type F = "all" | "scheduled" | "reminders";

export function MyListView() {
  const now = useNow();
  const hydrated = useHydrated();
  const list = useStore((s) => s.myList);
  const reminders = useStore((s) => s.reminders);
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const [filter, setFilter] = useState<F>("all");
  const next = (id: Film["id"]) => screenings.filter((s) => s.filmId === id && s.admission !== "private" && sessionState(s, now) !== "ended").sort((a, b) => a.startsAt - b.startsAt)[0];
  const items = list.map((id) => ({ film: films[id], sc: next(id) }));
  const shown = items.filter(({ sc }) => filter === "all" || (filter === "scheduled" ? !!sc : !!sc && reminders.includes(sc.id)));
  const up = shown.filter((x) => x.sc);
  const waiting = shown.filter((x) => !x.sc);
  const saved = list[0] ? films[list[0]] : undefined;
  const recs = filmList.filter((f) => !list.includes(f.id) && saved && f.genres.some((g) => saved.genres.includes(g))).slice(0, 2);

  return (
    <main className="page flex flex-col gap-7" style={{ paddingTop: 104 }}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-[34px] md:text-[43px]">My list</h1>
        <Segmented label="Filter my list" value={filter} onChange={setFilter} options={[{ value: "all", label: `Everything · ${list.length}` }, { value: "scheduled", label: "Has a screening" }, { value: "reminders", label: "Reminders on" }]} />
      </div>
      <div className="flex flex-col items-start gap-10 lg:flex-row">
        <section className="flex w-full flex-1 flex-col gap-3">
          {hydrated && list.length === 0 && (
            <Empty icon={<Heart className="sp-icon" style={{ width: 26, height: 26 }} />} title="Your list is empty" action={<Link href="/" className="sp-btn sp-btn--primary">Find something to watch</Link>}>
              Tap + on any film to save it here. We&apos;ll tell you when it&apos;s on.
            </Empty>
          )}
          {up.length > 0 && <span className="eyebrow">Screenings coming up</span>}
          <AnimatePresence initial={false}>
            {hydrated && up.map(({ film, sc }) => <Item key={film.id} film={film} sc={sc!} />)}
          </AnimatePresence>
          {waiting.length > 0 && <span className="eyebrow mt-4">Waiting for a screening</span>}
          <AnimatePresence initial={false}>
            {hydrated && waiting.map(({ film }) => <Item key={film.id} film={film} />)}
          </AnimatePresence>
        </section>
        <aside className="flex w-full flex-col gap-4 lg:w-[360px]">
          <Panel title="Reminders">
            <label className="flex items-center justify-between text-[14px]">Email reminders <Toggle checked={settings.emailReminders} onChange={(v) => setSetting("emailReminders", v)} label="Email reminders" /></label>
            <label className="flex items-center justify-between text-[14px]">Push notifications <Toggle checked={settings.pushReminders} onChange={(v) => setSetting("pushReminders", v)} label="Push" /></label>
            <Field label="Remind me">
              <select className="sp-select" value={settings.reminderLead} onChange={(e) => setSetting("reminderLead", Number(e.target.value) as 15 | 30 | 60)}>
                <option value={15}>15 minutes before</option><option value={30}>30 minutes before</option><option value={60}>1 hour before</option>
              </select>
            </Field>
          </Panel>
          {saved && recs.length > 0 && (
            <Panel title={`Because you saved ${saved.title}`}>
              <div className="grid grid-cols-2 gap-3">
                {recs.map((f) => {
                  const s = next(f.id);
                  return (
                    <Link key={f.id} className="sp-pcard" style={{ width: "auto" }} href={s ? `/screenings/${s.id}` : "/schedule"}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <div className="sp-pcard__art"><img src={f.poster} alt="" /></div>
                      <span className="sp-pcard__title">{f.title}</span>
                      <span className="sp-pcard__meta">{s ? (sessionState(s, now) === "live" ? "Now" : `${relativeDay(s.startsAt, now)} ${fmtTime(s.startsAt)}`) : "Not scheduled"}</span>
                    </Link>
                  );
                })}
              </div>
            </Panel>
          )}
        </aside>
      </div>
    </main>
  );
}

function Item({ film, sc }: { film: Film; sc?: Screening }) {
  const now = useNow();
  const router = useRouter();
  const plan = useStore((s) => s.plan);
  const toggleList = useStore((s) => s.toggleList);
  const reminded = useStore((s) => (sc ? s.reminders.includes(sc.id) : false));
  const toggleReminder = useStore((s) => s.toggleReminder);
  const b = sc ? screeningBadge(sc, plan, now) : null;
  return (
    <motion.div layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40, height: 0, marginTop: 0 }} transition={{ type: "spring", stiffness: 400, damping: 36 }} className="flex items-center gap-4 overflow-hidden rounded-lg p-3" style={{ background: "var(--surface-200)", border: "1px solid var(--line)" }}>
      <Link href={sc ? `/screenings/${sc.id}` : "#"} className="flex-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={film.poster} alt="" className="h-[96px] w-16 rounded object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <b className="text-[16px]">{film.title}</b>
        <div className="flex flex-wrap items-center gap-2">
          {b ? <Badge tone={b.tone}>{b.text}</Badge> : <Badge>Not scheduled</Badge>}
          <span className="text-[13px] text-ink-muted">{sc ? `${fmtDay(sc.startsAt)} · ${fmtTime(sc.startsAt)}${sc.liveScore ? " · live score" : ""}` : "No screening scheduled yet"}</span>
        </div>
        <span className="text-[12px] text-ink-faint">{sc ? (reminded ? "Reminder on" : b?.text === "Leaving soon" ? "Last screening on Space before it leaves the catalogue" : "No reminder") : film.genres.includes("Comedy") ? "Premiere members can host a private screening" : "We'll tell you as soon as it's on"}</span>
      </div>
      {sc ? (
        <>
          <button type="button" className="sp-btn sp-btn--ghost sp-btn--icon hidden sm:inline-flex" aria-label={reminded ? "Turn reminder off" : "Remind me"} aria-pressed={reminded} onClick={() => { toggleReminder(sc.id); toast(reminded ? "Reminder off" : "Reminder on"); }} style={{ color: reminded ? "var(--marquee)" : undefined }}>
            {reminded ? <BellRing className="sp-icon" /> : <Bell className="sp-icon" />}
          </button>
          <ItemAction sc={sc} />
        </>
      ) : film.genres.includes("Comedy") ? (
        <Button size="sm" onClick={() => router.push("/host")}>Host it yourself</Button>
      ) : (
        <Button size="sm" onClick={() => toast.success(`We'll tell you when ${film.title} is on`)}>Notify me</Button>
      )}
      <button type="button" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label={`Remove ${film.title}`} onClick={() => { toggleList(film.id); toast(`Removed ${film.title}`, { action: { label: "Undo", onClick: () => toggleList(film.id) } }); }}>
        <X className="sp-icon" />
      </button>
    </motion.div>
  );
}

function ItemAction({ sc }: { sc: Screening }) {
  const a = useAdmissionAction(sc);
  return (
    <Button size="sm" variant={a.variant === "secondary" ? "secondary" : "primary"} onClick={a.run} loading={a.busy}>
      {a.short}
    </Button>
  );
}
