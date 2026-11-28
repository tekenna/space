"use client";

import { ChevronRight, Clock, Search, SearchX, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Chip } from "@/components/ui/primitives";
import { PosterCard } from "@/components/viewer/cards";
import { useSearch } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { sessionState } from "@/lib/data";
import { fmtDay, fmtTime, naira, relativeDay } from "@/lib/format";

type Kind = "all" | "films" | "events" | "hosts";
const ease = [0.2, 0.8, 0.2, 1] as const;

export function SearchView() {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [kind, setKind] = useState<Kind>("all");
  const [when, setWhen] = useState<"" | "tonight" | "free" | "plan">("");
  const [recent, setRecent] = useState(["silent comedy", "buster keaton", "watch party this weekend"]);
  const deferred = useDeferredValue(q);
  const { data, isFetching } = useSearch(deferred);
  const input = useRef<HTMLInputElement>(null);
  const now = useNow();

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    const t = setTimeout(() => router.replace(deferred ? `/search?q=${encodeURIComponent(deferred)}` : "/search", { scroll: false }), 400);
    return () => clearTimeout(t);
  }, [deferred, router]);

  const commit = (v: string) => {
    setQ(v);
    if (v.trim()) setRecent((r) => [v.trim(), ...r.filter((x) => x !== v.trim())].slice(0, 5));
  };

  const films = (data?.films ?? []).filter(({ next }) => {
    if (!next) return false;
    if (when === "free") return next.admission === "free";
    if (when === "plan") return next.admission === "plan";
    if (when === "tonight") return next.startsAt - now < 8 * 3600_000;
    return true;
  });
  const events = data?.events ?? [];
  const hosts = data?.hosts ?? [];
  const total = films.length + events.length + hosts.length;
  const showFilms = kind === "all" || kind === "films";
  const showEvents = kind === "all" || kind === "events";
  const showHosts = (kind === "all" || kind === "hosts") && hosts.length > 0;

  return (
    <main className="page flex flex-col gap-7" style={{ paddingTop: 100 }}>
      <motion.form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          commit(q);
        }}
        className="flex h-16 items-center gap-3.5 rounded-lg px-5"
        style={{ background: "var(--surface-200)", border: "2px solid", borderColor: "var(--marquee)" }}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Search className="sp-icon" style={{ width: 24, height: 24, color: "var(--ink-muted)" }} />
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Films, genres, directors, events"
          aria-label="Search films and events"
          className="min-w-0 flex-1 bg-transparent outline-none"
          style={{ font: "500 22px var(--font-sans)", color: "var(--ink)", caretColor: "var(--marquee)" }}
        />
        {isFetching && <span className="sp-spinner" style={{ width: 18, height: 18, borderWidth: 2 }} aria-label="Searching" />}
        {q && (
          <Button type="button" variant="ghost" size="sm" onClick={() => { setQ(""); input.current?.focus(); }}>
            <X className="sp-icon" />
            Clear
          </Button>
        )}
      </motion.form>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", "All results"],
            ["films", "Films"],
            ["events", "Live events"],
            ["hosts", "Hosts & organizers"],
          ] as [Kind, string][]
        ).map(([k, l]) => (
          <Chip key={k} active={kind === k} onClick={() => setKind(k)} count={k === "all" && deferred ? total : undefined}>
            {l}
          </Chip>
        ))}
        <span className="mx-1.5 h-6 w-px bg-line" />
        {(
          [
            ["tonight", "Tonight"],
            ["free", "Free"],
            ["plan", "In my plan"],
          ] as const
        ).map(([k, l]) => (
          <Chip key={k} active={when === k} onClick={() => setWhen(when === k ? "" : k)}>
            {l}
          </Chip>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {deferred && total === 0 && data ? (
          <motion.section key="empty" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl p-6" style={{ border: "1px dashed #3a3a3a" }}>
            <div className="sp-empty" style={{ maxWidth: "none", flexDirection: "row", gap: 20, textAlign: "left", justifyContent: "flex-start", padding: "12px 0", flexWrap: "wrap" }}>
              <div className="sp-empty__icon">
                <SearchX className="sp-icon" style={{ width: 26, height: 26 }} />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3>No screenings for &ldquo;{deferred}&rdquo;</h3>
                <p>
                  Check the spelling, or try a genre like{" "}
                  <button type="button" onClick={() => commit("silent")} style={{ color: "var(--marquee)", background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit" }}>silent</button>{" "}
                  or{" "}
                  <button type="button" onClick={() => commit("horror")} style={{ color: "var(--marquee)", background: "none", border: 0, padding: 0, cursor: "pointer", font: "inherit" }}>horror</button>. Films without an upcoming screening don&apos;t show here.
                </p>
              </div>
              <span className="flex-1" />
              <Button onClick={() => toast.success("We'll email you when it's scheduled")}>Notify me when it&apos;s scheduled</Button>
            </div>
          </motion.section>
        ) : (
          <motion.div key="results" className="flex flex-col gap-7" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {showFilms && films.length > 0 && (
              <section className="flex flex-col gap-3.5">
                <h2 className="m-0 text-[20px] font-bold">{deferred ? "Films with upcoming screenings" : "Popular this week"}</h2>
                <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
                  {films.map(({ film, next }, k) => (
                    <motion.div key={film.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.04, ease }} style={{ flex: "0 0 176px" }}>
                      <PosterCard sc={next!} width={176} showTime={sessionState(next!, now) !== "live" && next!.startsAt - now < 8 * 3600_000} meta={`${film.year} · ${sessionState(next!, now) === "live" ? "Live now" : `${relativeDay(next!.startsAt, now)} ${fmtTime(next!.startsAt)}`}`} />
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            <div className="flex flex-col gap-6 lg:flex-row">
              {showEvents && events.length > 0 && (
                <section className="flex flex-1 flex-col gap-3">
                  <h2 className="m-0 text-[20px] font-bold">Live events</h2>
                  {events.map((e, k) => (
                    <motion.div key={e.slug} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.06 }} whileHover={{ x: 4 }}>
                      <Link href={`/events/${e.slug}`} className="flex items-center gap-4 rounded-lg p-3 no-underline" style={{ background: "var(--surface-200)", color: "var(--ink)" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={e.image} alt="" className="w-[120px] rounded object-cover md:w-[200px]" style={{ aspectRatio: "16/9" }} />
                        <div className="flex flex-1 flex-col gap-1.5">
                          {e.status === "on-air" ? <Badge tone="live" style={{ alignSelf: "flex-start" }}>On air</Badge> : <Badge tone="onart" style={{ alignSelf: "flex-start" }}>{fmtDay(e.startsAt)} · {fmtTime(e.startsAt)}</Badge>}
                          <b className="text-[16px]">{e.title}</b>
                          <span className="text-[13px] text-ink-muted">
                            {e.tiers.length > 1 ? `${e.org} · ${e.tiers.map((t) => `${t.name} ${naira(t.price)}`).join(" · ")}` : `${e.summary.split(":")[0]} · ${naira(e.tiers[0].price)}`}
                          </span>
                        </div>
                        <ChevronRight className="sp-icon" />
                      </Link>
                    </motion.div>
                  ))}
                </section>
              )}
              {showHosts && (
                <section className="flex flex-1 flex-col gap-3">
                  <h2 className="m-0 text-[20px] font-bold">Hosts &amp; organizers</h2>
                  {hosts.map((h) => (
                    <div key={h.name} className="flex items-center gap-3 rounded-lg p-3" style={{ background: "var(--surface-200)" }}>
                      <Avatar initials={h.initials} tone="a4" size={40} />
                      <div className="flex flex-col">
                        <b>{h.name}</b>
                        <span className="text-[13px] text-ink-muted">{h.sub}</span>
                      </div>
                    </div>
                  ))}
                </section>
              )}
              <section className="flex w-full flex-col gap-3 lg:w-[420px]">
                {recent.length > 0 && (
                  <>
                    <h2 className="m-0 text-[20px] font-bold">Recent searches</h2>
                    <div className="flex flex-col rounded-lg" style={{ background: "var(--surface-200)" }}>
                      <AnimatePresence initial={false}>
                        {recent.map((r) => (
                          <motion.div key={r} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 overflow-hidden border-b border-[#1f1f1f] text-[14px] last:border-0">
                            <button type="button" onClick={() => commit(r)} className="flex flex-1 items-center gap-3 px-4 py-3.5 text-left" style={{ background: "none", border: 0, color: "var(--ink)", cursor: "pointer", font: "inherit" }}>
                              <Clock className="sp-icon text-ink-faint" />
                              {r}
                            </button>
                            <button type="button" aria-label={`Remove ${r}`} onClick={() => setRecent((x) => x.filter((y) => y !== r))} className="mr-2 grid h-9 w-9 place-items-center rounded-full" style={{ background: "none", border: 0, color: "var(--ink-faint)", cursor: "pointer" }}>
                              <X className="sp-icon" style={{ width: 16, height: 16 }} />
                            </button>
                          </motion.div>
                        ))}
                      </AnimatePresence>
                    </div>
                  </>
                )}
                <h2 className="m-0 mt-3 text-[20px] font-bold">Try</h2>
                <div className="flex flex-wrap gap-2">
                  {["Film noir", "Live score", "Free tonight", "Buster Keaton", "Horror"].map((t) => (
                    <Chip key={t} onClick={() => (t === "Free tonight" ? (setQ(""), setWhen("free")) : commit(t === "Live score" ? "silent" : t))}>
                      {t}
                    </Chip>
                  ))}
                </div>
              </section>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
