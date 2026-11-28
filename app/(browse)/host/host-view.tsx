"use client";

import { CalendarCheck, Check, Info, Plus, Search } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlays";
import { Avatar, Badge, Field } from "@/components/ui/primitives";
import { celebrate } from "@/components/viewer/admission";
import { useNow } from "@/lib/clock";
import { films, type FilmId } from "@/lib/data";
import { dayKey, fmtDay, fmtTime, runtime } from "@/lib/format";
import { useHydrated, useStore, type HostedScreening } from "@/lib/store";

const cleared: FilmId[] = ["notld", "metropolis", "carnival", "kid", "general", "detour", "nosferatu", "caligari"];
const times = ["6:00 PM", "7:00 PM", "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM", "10:00 PM", "11:00 PM"];
const email = z.email();
const toneFor = (s: string) => `a${(s.charCodeAt(0) % 5) + 1}`;
const initialsOf = (n: string) => n.split(/[\s.@]+/).filter(Boolean).slice(0, 2).map((x) => x[0]!.toUpperCase()).join("");
const ease = [0.2, 0.8, 0.2, 1] as const;

export function HostView({ editId }: { editId?: string }) {
  const router = useRouter();
  const now = useNow();
  const hydrated = useHydrated();
  const plan = useStore((s) => s.plan);
  const hosted = useStore((s) => s.hosted);
  const host = useStore((s) => s.host);
  const update = useStore((s) => s.updateHosted);
  const cancel = useStore((s) => s.cancelHosted);
  const existing = editId ? hosted.find((h) => h.id === editId) : undefined;

  const days = useMemo(() => Array.from({ length: 21 }, (_, i) => now + (i + 1) * 86400_000), [now]);
  const [filmId, setFilmId] = useState<FilmId>(existing?.filmId ?? "notld");
  const [day, setDay] = useState(existing ? dayKey(existing.startsAt) : dayKey(days[5]));
  const [time, setTime] = useState(existing ? fmtTime(existing.startsAt) : "9:00 PM");
  const [guests, setGuests] = useState<HostedScreening["guests"]>(existing?.guests ?? [
    { email: "tolu@example.com", name: "Tolu Kehinde", status: "going" },
    { email: "zainab@example.com", name: "Zainab Bello", status: "going" },
    { email: "ife@example.com", name: "Ifeoma Eze", status: "pending" },
  ]);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState<string>();
  const [opts, setOpts] = useState({ chat: true, voice: existing?.voice ?? true, early: false });
  const [note, setNote] = useState(existing?.note ?? "Friday film club, horror edition. Voice is on, cameras optional. We start on time!");
  const [more, setMore] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);

  // Keep the form in sync once persisted state arrives for an existing screening
  const [seeded, setSeeded] = useState(false);
  if (existing && hydrated && !seeded) {
    setSeeded(true);
    setFilmId(existing.filmId);
    setDay(dayKey(existing.startsAt));
    setTime(fmtTime(existing.startsAt));
    setGuests(existing.guests);
    setNote(existing.note);
  }

  const film = films[filmId];
  const active = guests.filter((g) => g.status !== "revoked");
  const used = hosted.filter((h) => h.id !== editId).length + 1;
  const quota = 4;
  const left = Math.max(0, quota - used + (existing ? 1 : 0));
  const startsAt = useMemo(() => {
    const [hm, ap] = time.split(" ");
    const [h, m] = hm.split(":").map(Number);
    const hour = (h % 12) + (ap === "PM" ? 12 : 0);
    return new Date(`${day}T${String(hour).padStart(2, "0")}:${String(m).padStart(2, "0")}:00+01:00`).getTime();
  }, [day, time]);
  const canHost = plan === "premiere" || !!existing;

  const add = () => {
    const v = draft.trim();
    if (!email.safeParse(v).success) return setErr("Enter a full email address");
    if (active.some((g) => g.email === v)) return setErr("Already invited");
    if (active.length >= 10) return setErr("Rooms hold up to 10 guests");
    setGuests((g) => [...g, { email: v, name: v.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), status: "pending" }]);
    setDraft("");
    setErr(undefined);
  };

  const submit = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    setBusy(false);
    if (existing) {
      update(existing.id, (h) => ({ ...h, filmId, startsAt, guests, voice: opts.voice, note }));
      toast.success("Changes saved", { description: "Guests were told about anything that changed." });
      return;
    }
    const id = `private-${Math.random().toString(36).slice(2, 8)}`;
    host({ id, filmId, startsAt, guests, voice: opts.voice, camera: opts.voice, note });
    celebrate();
    toast.success(`Scheduled · ${guests.length} invites sent`, { description: `${film.title}, ${fmtDay(startsAt)} at ${fmtTime(startsAt)}` });
    router.push(`/host/${id}`);
  };

  return (
    <main className="page flex flex-col gap-8" style={{ paddingTop: 104 }}>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div className="flex flex-col gap-2">
          <span className="sp-overline">Private cinema</span>
          <h1 className="display text-[34px] md:text-[43px]">{existing ? "Manage your screening" : "Host a screening"}</h1>
        </div>
        <div className="flex items-center gap-3 rounded-full px-4 py-2.5" style={{ background: "var(--surface-200)", border: "1px solid var(--line)" }}>
          <Badge tone="premium">Premiere</Badge>
          <span className="text-[13px] text-ink-muted"><b className="text-ink">{left} of {quota}</b> private screenings left this month · up to 10 guests each</span>
        </div>
      </div>

      {hydrated && !canHost && (
        <div className="sp-alert sp-alert--info" style={{ maxWidth: "none" }}>
          <Info className="sp-icon" style={{ width: 20, height: 20 }} />
          <div className="flex-1">
            <div className="sp-alert__title">Hosting is included with Premiere</div>
            <div className="sp-alert__text">Plan your screening below; you&apos;ll be asked to upgrade before invites go out. Guests only need a free account.</div>
          </div>
          <ButtonLink href="/plans" size="sm" variant="primary">See plans</ButtonLink>
        </div>
      )}

      {!existing && hosted.length > 0 && (
        <div className="no-scrollbar flex gap-3 overflow-x-auto">
          {hosted.map((h) => (
            <Link key={h.id} href={`/host/${h.id}`} className="flex flex-none items-center gap-3 rounded-lg p-2.5 pr-4 no-underline" style={{ background: "var(--surface-200)", border: "1px solid var(--line)", color: "var(--ink)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={films[h.filmId].poster} alt="" className="h-[54px] w-9 rounded object-cover" />
              <span className="flex flex-col">
                <b className="text-[14px]">{films[h.filmId].title}</b>
                <span className="text-[12px] text-ink-faint">{fmtDay(h.startsAt)} · {h.guests.filter((g) => g.status === "going").length} going</span>
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-col items-start gap-10 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-10">
          <Step n={1} title="Choose a film" aside="Only titles cleared for private screenings">
            <LayoutGroup>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {cleared.slice(0, 4).map((id) => (
                  <FilmPick key={id} id={id} on={filmId === id} onPick={() => setFilmId(id)} />
                ))}
                <button type="button" onClick={() => setMore(true)} className="flex flex-col items-center justify-center gap-2 rounded-lg text-[13px] font-semibold" style={{ aspectRatio: "2/3", border: "2px dashed var(--line-strong)", background: "transparent", color: "var(--ink-muted)", cursor: "pointer" }}>
                  <Search className="sp-icon" />
                  Browse {cleared.length - 4} more
                </button>
              </div>
            </LayoutGroup>
          </Step>

          <Step n={2} title="Pick a date and time">
            <div className="grid gap-3.5 sm:grid-cols-3">
              <Field label="Date">
                <select className="sp-select" value={day} onChange={(e) => setDay(e.target.value)}>
                  {days.map((d) => (
                    <option key={d} value={dayKey(d)}>{fmtDay(d)} 2026</option>
                  ))}
                </select>
              </Field>
              <Field label="Start time">
                <select className="sp-select" value={time} onChange={(e) => setTime(e.target.value)}>
                  {times.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Timezone">
                <select className="sp-select" disabled><option>West Africa Time (WAT)</option></select>
              </Field>
            </div>
            <motion.div key={filmId} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5 text-[13px]" style={{ color: "var(--success)" }}>
              <CalendarCheck className="sp-icon" style={{ width: 16, height: 16 }} />
              {film.title} is cleared for private screenings, with no end date.
            </motion.div>
          </Step>

          <Step n={3} title="Invite your people" aside={`${active.length} of 10 guests`}>
            <form className="flex gap-2.5" onSubmit={(e) => { e.preventDefault(); add(); }}>
              <input className={`sp-input flex-1 ${err ? "is-error" : ""}`} value={draft} onChange={(e) => { setDraft(e.target.value); setErr(undefined); }} placeholder="Email address or Space username" aria-label="Guest email" aria-invalid={!!err} />
              <Button type="submit"><Plus className="sp-icon" />Add</Button>
            </form>
            {err && <span className="sp-hint is-error -mt-3">{err}</span>}
            <div className="flex flex-col rounded-lg" style={{ background: "var(--surface-200)", border: "1px solid var(--line)" }}>
              <AnimatePresence initial={false}>
                {guests.map((g) => (
                  <motion.div key={g.email} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: g.status === "revoked" ? 0.5 : 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-0">
                    <Avatar initials={initialsOf(g.name)} tone={toneFor(g.name)} />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <b className="truncate text-[14px]">{g.name}</b>
                      <span className="truncate text-[12px] text-ink-faint">{g.status === "pending" ? "Invite sent · expires after the show" : g.email}</span>
                    </div>
                    <Badge tone={g.status === "going" ? "free" : g.status === "revoked" ? "soldout" : "default"}>{g.status === "going" ? "Going" : g.status === "revoked" ? "Revoked" : g.status === "declined" ? "Can't make it" : "Pending"}</Badge>
                    {g.status === "pending" && <Button size="sm" variant="ghost" onClick={() => toast(`Invite resent to ${g.email}`)}>Resend</Button>}
                    {g.status !== "revoked" ? (
                      <Button size="sm" variant="ghost" onClick={() => setGuests((x) => (existing ? x.map((y) => (y.email === g.email ? { ...y, status: "revoked" } : y)) : x.filter((y) => y.email !== g.email)))}>
                        {g.status === "pending" ? "Revoke" : "Remove"}
                      </Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => setGuests((x) => x.map((y) => (y.email === g.email ? { ...y, status: "pending" } : y)))}>Restore</Button>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </Step>

          <Step n={4} title="Room settings">
            <div className="grid gap-3 sm:grid-cols-3">
              {(
                [
                  ["chat", "Text chat & reactions", "Open for everyone in the room"],
                  ["voice", "Voice & camera", "Guests join muted, camera off"],
                  ["early", "Lobby 30 min early", "Default is 15 minutes"],
                ] as const
              ).map(([k, t, d]) => (
                <label key={k} className="sp-check panel p-4" style={{ borderColor: opts[k] ? "rgba(245,177,76,.45)" : undefined }}>
                  <input type="checkbox" checked={opts[k]} onChange={(e) => setOpts((o) => ({ ...o, [k]: e.target.checked }))} />
                  <span><b>{t}</b><small>{d}</small></span>
                </label>
              ))}
            </div>
            <Field label="Note to guests">
              <textarea className="sp-textarea" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
            </Field>
          </Step>
        </div>

        <aside className="flex w-full flex-col gap-4 lg:sticky lg:top-[96px] lg:w-[380px]">
          <span className="sp-overline">What guests will see</span>
          <div className="relative overflow-hidden rounded-xl" style={{ aspectRatio: "4/5" }}>
            <AnimatePresence mode="popLayout">
              { }
              <motion.img key={filmId} src={film.poster} alt="" className="absolute inset-0 h-full w-full object-cover" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease }} />
            </AnimatePresence>
            <div className="absolute inset-0" style={{ background: "linear-gradient(0deg,rgba(0,0,0,.95),rgba(0,0,0,0) 55%)" }} />
            <div className="absolute inset-x-5 bottom-5 flex flex-col gap-1.5">
              <span className="text-[13px] text-ink-muted"><b className="text-ink">Ada</b> invited you to a private screening</span>
              <span style={{ font: "700 26px/1.05 var(--font-display)", letterSpacing: "-.02em" }}>{film.title}</span>
              <span className="text-[13px] text-ink-muted">{fmtDay(startsAt)} · {fmtTime(startsAt)} WAT · {runtime(film.runtime)}</span>
              {note && <span className="mt-1 text-[13px] italic text-[#d6d6d6]">&ldquo;{note}&rdquo;</span>}
            </div>
          </div>
          <div className="flex gap-2"><span className="sp-btn sp-btn--primary sp-btn--sm pointer-events-none">I&apos;m going</span><span className="sp-btn sp-btn--sm pointer-events-none">Can&apos;t make it</span></div>
          <div className="h-px bg-line" />
          {canHost ? (
            <Button variant="primary" size="lg" loading={busy} disabled={left <= 0 && !existing} onClick={submit}>
              {existing ? "Save changes" : `Schedule & send ${active.length} invite${active.length === 1 ? "" : "s"}`}
            </Button>
          ) : (
            <ButtonLink variant="primary" size="lg" href="/plans">Get Premiere to send invites</ButtonLink>
          )}
          {existing && (
            <div className="flex gap-2">
              <ButtonLink href={`/rooms/${existing.id}`} className="flex-1">Open the room</ButtonLink>
              <Button variant="danger" className="flex-1" onClick={() => setConfirmCancel(true)}>Cancel screening</Button>
            </div>
          )}
          <span className="text-[12px] leading-[18px] text-ink-faint">The film starts at {fmtTime(startsAt)} even if you&apos;re not there yet. Invite links only work for the person they were sent to.</span>
        </aside>
      </div>

      <Modal open={more} onOpenChange={setMore} title="Cleared for private screenings" width={640}>
        <div className="mt-4 grid grid-cols-4 gap-3 pb-6">
          {cleared.map((id) => (
            <FilmPick key={id} id={id} on={filmId === id} onPick={() => { setFilmId(id); setMore(false); }} />
          ))}
        </div>
      </Modal>
      <Modal open={confirmCancel} onOpenChange={setConfirmCancel} title="Cancel this screening?" description={`Everyone invited will get an email. This uses no screening from your monthly allowance.`} footer={<><Button onClick={() => setConfirmCancel(false)}>Keep it</Button><Button variant="danger" onClick={() => { cancel(existing!.id); toast("Screening cancelled. Guests were notified."); router.push("/account"); }}>Cancel screening</Button></>} />
    </main>
  );
}

function Step({ n, title, aside, children }: { n: number; title: string; aside?: string; children: React.ReactNode }) {
  return (
    <motion.section className="flex flex-col gap-4" initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.45, ease }}>
      <div className="flex items-center gap-3 text-[18px] font-bold">
        <span className="grid h-7 w-7 place-items-center rounded-full text-[13px]" style={{ background: "var(--marquee)", color: "var(--on-marquee)" }}>{n}</span>
        {title}
        <span className="flex-1" />
        {aside && <span className="text-[13px] font-medium text-ink-faint">{aside}</span>}
      </div>
      {children}
    </motion.section>
  );
}

function FilmPick({ id, on, onPick }: { id: FilmId; on: boolean; onPick: () => void }) {
  const f = films[id];
  return (
    <motion.button type="button" aria-pressed={on} aria-label={f.title} onClick={onPick} whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} className="relative overflow-hidden rounded-lg p-0" style={{ aspectRatio: "2/3", border: 0, cursor: "pointer", background: "var(--surface-300)" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={f.poster} alt="" className="h-full w-full object-cover" style={{ opacity: on ? 1 : 0.7, transition: "opacity .2s" }} />
      {on && <motion.span layoutId="film-pick" className="absolute inset-0 rounded-lg" style={{ boxShadow: "inset 0 0 0 3px var(--marquee)" }} />}
      {on && (
        <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full" style={{ background: "var(--marquee)", color: "var(--on-marquee)" }}>
          <Check className="sp-icon" style={{ width: 14, height: 14, strokeWidth: 3 }} />
        </motion.span>
      )}
    </motion.button>
  );
}
