"use client";

import clsx from "clsx";
import { Bell, BellRing, Check, Play, Plus, Share2, Ticket, X } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button, RoundButton } from "@/components/ui/button";
import { Avatars, Badge, Rating, SeatMeter } from "@/components/ui/primitives";
import { useAdmissionAction } from "@/components/viewer/admission";
import { screeningBadge } from "@/components/viewer/cards";
import { useNow } from "@/lib/clock";
import { filmList, films, people, screeningsFor, sessionState, type Screening } from "@/lib/data";
import { fmtTime, naira, relativeDay, runtime } from "@/lib/format";
import { useStore } from "@/lib/store";

const ease = [0.2, 0.8, 0.2, 1] as const;

export function ScreeningDetail({ sc, onClose }: { sc: Screening; onClose?: () => void }) {
  const film = films[sc.filmId];
  const now = useNow();
  const router = useRouter();
  const plan = useStore((s) => s.plan);
  const inList = useStore((s) => s.myList.includes(film.id));
  const reminded = useStore((s) => s.reminders.includes(sc.id));
  const toggleList = useStore((s) => s.toggleList);
  const toggleReminder = useStore((s) => s.toggleReminder);
  const action = useAdmissionAction(sc);
  const st = sessionState(sc, now);
  const shows = screeningsFor(film.id).filter((s) => sessionState(s, now) !== "ended").sort((a, b) => a.startsAt - b.startsAt);
  const like = filmList.filter((f) => f.id !== film.id && f.genres.some((g) => film.genres.includes(g))).slice(0, 3);
  const likeFill = like.length < 3 ? [...like, ...filmList.filter((f) => f.id !== film.id && !like.includes(f)).slice(0, 3 - like.length)] : like;
  const friends = people.friends.filter((f) => sc.friendsGoing?.includes(f.first));

  const share = async () => {
    const url = window.location.origin + `/screenings/${sc.id}`;
    try {
      if (navigator.share) await navigator.share({ title: film.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {}
  };

  const close = onClose ?? (() => router.push("/"));

  return (
    <article aria-label={`${film.title}, screening details`} style={{ background: "#181818", borderRadius: 8, overflow: "hidden", boxShadow: "0 30px 100px rgba(0,0,0,.8)" }}>
      <div className="relative h-[300px] md:h-[506px]">
        <motion.img layoutId={`art-${sc.id}`} src={film.still ?? film.poster} alt="" className="block h-full w-full object-cover" style={film.still ? undefined : { objectPosition: "50% 25%" }} initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 1.2, ease }} />
        <div className="absolute inset-0" style={{ background: "linear-gradient(0deg,#181818 2%,rgba(24,24,24,0) 50%)" }} />
        <button type="button" className="sp-round" aria-label="Close" onClick={close} style={{ position: "absolute", top: 16, right: 16, background: "#181818", border: 0, width: 40, height: 40 }}>
          <X className="sp-icon" />
        </button>
        <motion.div className="absolute bottom-6 left-5 right-5 flex flex-col gap-4 md:bottom-11 md:left-12 md:gap-5" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15, duration: 0.5, ease }}>
          <span className="text-[40px] md:text-[62px]" style={{ fontFamily: "var(--font-display)", fontWeight: 700, lineHeight: 1.05, letterSpacing: "-.025em", textShadow: "0 4px 24px rgba(0,0,0,.5)" }}>
            {film.title}
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant={action.variant} size="lg" onClick={action.run} loading={action.busy}>
              {st === "live" ? <Play className="sp-icon" style={{ fill: "currentColor" }} /> : <Ticket className="sp-icon" />}
              {action.label}
            </Button>
            <RoundButton label={inList ? "Remove from my list" : "Add to my list"} active={inList} style={{ width: 44, height: 44 }} onClick={() => { toggleList(film.id); toast(inList ? "Removed from My list" : "Added to My list"); }}>
              {inList ? <Check className="sp-icon" /> : <Plus className="sp-icon" />}
            </RoundButton>
            {st !== "live" && (
              <RoundButton label={reminded ? "Cancel reminder" : "Remind me"} active={reminded} style={{ width: 44, height: 44 }} onClick={() => { toggleReminder(sc.id); toast(reminded ? "Reminder off" : "We'll remind you 30 minutes before"); }}>
                {reminded ? <BellRing className="sp-icon" /> : <Bell className="sp-icon" />}
              </RoundButton>
            )}
            <RoundButton label="Share" style={{ width: 44, height: 44 }} onClick={share}>
              <Share2 className="sp-icon" />
            </RoundButton>
          </div>
        </motion.div>
      </div>

      <div className="flex flex-col gap-11 px-5 pb-10 pt-2 md:px-12 md:pb-12">
        <div className="flex flex-col gap-8 md:flex-row md:gap-10">
          <div className="flex flex-[2] flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2.5 text-[15px]">
              <span className="sp-match" style={{ fontSize: 15, color: st === "live" ? "var(--live)" : undefined }}>
                {st === "live" ? "Live now" : `${relativeDay(sc.startsAt, now)} · ${fmtTime(sc.startsAt)}`}
              </span>
              <span className="text-ink-muted">{film.year}</span>
              <Rating>{film.rating}</Rating>
              <span className="text-ink-muted">{runtime(film.runtime)}</span>
              <Rating>HD</Rating>
              <Rating>CC</Rating>
            </div>
            <AdmissionLine sc={sc} plan={plan} />
            <p className="m-0 text-[16px] leading-[25px]">{film.synopsis}</p>
            <SeatMeter taken={sc.taken} capacity={sc.capacity} style={{ maxWidth: 360 }} />
          </div>
          <div className="flex flex-1 flex-col gap-3 text-[14px] leading-[21px]">
            {friends.length > 0 && (
              <div className="flex items-center gap-2.5">
                <Avatars people={friends} />
                <span><span className="text-ink-faint">Going:</span> {friends.map((f) => f.first).join(", ")}</span>
              </div>
            )}
            <span><span className="text-ink-faint">Director:</span> {film.director}</span>
            <span><span className="text-ink-faint">Genres:</span> {film.genres.join(", ")}</span>
            <span><span className="text-ink-faint">Audio &amp; captions:</span> {film.genres.includes("Silent") ? "Intertitles · English CC" : "English · CC"}</span>
            <span><span className="text-ink-faint">Lobby opens:</span> 15 min before</span>
            {sc.liveScore && <span><span className="text-ink-faint">Music:</span> Live score</span>}
          </div>
        </div>

        {shows.length > 0 && (
          <section className="flex flex-col gap-1.5">
            <div className="mb-2.5 flex items-baseline justify-between">
              <h3 className="m-0 text-[24px] font-bold">Showtimes</h3>
              <span className="text-[14px] text-ink-muted">Times in WAT</span>
            </div>
            {shows.map((s, k) => (
              <ShowRow key={s.id} sc={s} n={k + 1} active={s.id === sc.id} />
            ))}
          </section>
        )}

        <section className="flex flex-col gap-4">
          <h3 className="m-0 text-[24px] font-bold">More like this</h3>
          <div className="grid gap-3 md:grid-cols-3">
            {likeFill.map((f, k) => {
              const next = screeningsFor(f.id).filter((s) => sessionState(s, now) !== "ended").sort((a, b) => a.startsAt - b.startsAt)[0];
              const b = next ? screeningBadge(next, plan, now) : null;
              return (
                <motion.div key={f.id} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: k * 0.06 }} whileHover={{ y: -3 }}>
                  <Link href={next ? `/screenings/${next.id}` : "/schedule"} replace={!!onClose} className="flex gap-3.5 rounded-md p-3 no-underline" style={{ background: "#2f2f2f", color: "var(--ink)" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.poster} alt="" className="w-[86px] flex-none rounded object-cover" style={{ aspectRatio: "2/3" }} />
                    <div className="flex min-w-0 flex-col gap-2">
                      <span style={{ font: "700 19px/1.08 var(--font-display)", letterSpacing: ".01em" }}>{f.title}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        {b && <Badge tone={b.tone}>{b.text}</Badge>}
                        <Rating>{f.rating}</Rating>
                        <span className="text-[12px] text-ink-muted">{runtime(f.runtime)}{next ? ` · ${relativeDay(next.startsAt, now)} ${fmtTime(next.startsAt)}` : ""}</span>
                      </div>
                      <span className="text-[13px] leading-[19px] text-[#d6d6d6]">{f.synopsis}</span>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>
    </article>
  );
}

function AdmissionLine({ sc, plan }: { sc: Screening; plan: string }) {
  const map: Record<string, [React.ComponentProps<typeof Badge>["tone"], string, string]> = {
    free: ["free", "Free", "RSVP holds a seat. No payment."],
    ticket: ["premium", "Premium", `${naira(sc.price ?? 0)} ticket, or included with Premiere`],
    plan: ["members", plan === "premiere" ? "In your plan" : "Premiere", "Included with Premiere"],
    private: ["private", "Private", "Invitation required"],
    event: ["premium", "Live event", "Tickets from the organizer"],
  };
  const [tone, text, sub] = map[sc.admission];
  return (
    <div className="flex items-center gap-2.5">
      <Badge tone={tone}>{text}</Badge>
      <span className="text-[13px] text-ink-muted">{sub}</span>
    </div>
  );
}

function ShowRow({ sc, n, active }: { sc: Screening; n: number; active: boolean }) {
  const film = films[sc.filmId];
  const now = useNow();
  const action = useAdmissionAction(sc);
  const router = useRouter();
  return (
    <motion.div
      layout
      onClick={() => !active && router.replace(`/screenings/${sc.id}`, { scroll: false })}
      className={clsx("show-row cursor-pointer rounded-md")}
      style={{ background: active ? "#2a2a2a" : "transparent", borderBottom: active ? "1px solid transparent" : "1px solid #2a2a2a" }}
      whileHover={{ backgroundColor: active ? "#2a2a2a" : "#1f1f1f" }}
    >
      <span style={{ font: "700 22px var(--font-display)", color: "var(--ink-faint)" }}>{n}</span>
      <div className="flex flex-col">
        <b className="text-[20px]">{fmtTime(sc.startsAt)}</b>
        <span className="text-[12px] text-ink-faint">{sessionState(sc, now) === "live" ? "Live now" : relativeDay(sc.startsAt, now)}</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={film.still ?? film.poster} alt="" className="hidem w-[168px] rounded object-cover" style={{ aspectRatio: "16/9", objectPosition: `${20 + n * 25}% 40%` }} />
      <div className="flex min-w-0 flex-col gap-1.5">
        <b className="text-[15px]">{sc.label}</b>
        <span className="text-[13px] leading-[19px] text-ink-muted">{sc.note ?? `${sc.capacity - sc.taken} seats left · live chat and reactions`}</span>
      </div>
      <Button size="sm" variant={active ? (action.variant === "light" ? "light" : "primary") : "secondary"} onClick={(e) => { e.stopPropagation(); action.run(); }} loading={action.busy}>
        {action.short}
      </Button>
    </motion.div>
  );
}
