"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { Chip, Reveal } from "@/components/ui/primitives";
import { CollectionTile, Lane, OnNowCard, PosterCard, RankCard, RowHeader } from "@/components/viewer/cards";
import { Hero } from "@/components/viewer/hero";
import { useNow } from "@/lib/clock";
import { collections, films, screenings, sessionState } from "@/lib/data";
import { dayKey, fmtTime, relativeDay } from "@/lib/format";

const genres = ["All", "Live now", "Tonight", "Free", "Silent era", "Film noir", "Horror", "Comedy", "Romance", "Watch parties", "Live events"];
const top = ["charade", "notld", "metropolis", "nosferatu", "detour", "general"] as const;

export function HomeView() {
  const now = useNow();
  const [filter, setFilter] = useState("All");

  const { onNow, tonight, silent } = useMemo(() => {
    const pub = screenings.filter((s) => s.admission !== "private" || s.id === "charade-party");
    const onNow = pub.filter((s) => sessionState(s, now) === "live");
    const tonight = screenings
      .filter((s) => s.admission !== "private" && sessionState(s, now) !== "live" && sessionState(s, now) !== "ended" && s.startsAt - now < 6 * 3600_000)
      .sort((a, b) => a.startsAt - b.startsAt);
    const seen = new Set<string>();
    const silent = screenings
      .filter((s) => films[s.filmId].genres.includes("Silent") && s.admission !== "private" && sessionState(s, now) !== "ended")
      .sort((a, b) => a.startsAt - b.startsAt)
      .filter((s) => (seen.has(s.filmId) ? false : (seen.add(s.filmId), true)));
    return { onNow, tonight, silent };
  }, [now]);

  const match = (filmId: keyof typeof films, admission: string, live: boolean) => {
    const f = films[filmId];
    switch (filter) {
      case "All": return true;
      case "Live now": return live;
      case "Tonight": return true;
      case "Free": return admission === "free";
      case "Silent era": return f.genres.includes("Silent");
      case "Film noir": return f.genres.includes("Film noir");
      case "Horror": return f.genres.includes("Horror");
      case "Comedy": return f.genres.includes("Comedy");
      case "Romance": return f.genres.includes("Romance");
      case "Watch parties": return admission === "private";
      default: return true;
    }
  };

  const filtered = filter === "All" ? null : screenings
    .filter((s) => sessionState(s, now) !== "ended" && (s.admission !== "private" || s.id === "charade-party"))
    .filter((s) => match(s.filmId, s.admission, sessionState(s, now) === "live"))
    .filter((s) => filter !== "Tonight" || dayKey(s.startsAt) === dayKey(now) || s.startsAt - now < 6 * 3600_000)
    .sort((a, b) => a.startsAt - b.startsAt);

  return (
    <main>
      <Hero />
      <div className="relative z-[2] -mt-2 flex flex-col gap-10 pb-16 md:-mt-10 md:gap-12">
        <div className="lane" style={{ gap: 8 }} role="toolbar" aria-label="Filter">
          {genres.map((g) => (
            <Chip key={g} active={filter === g} onClick={() => setFilter(g)}>
              {g}
            </Chip>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {filtered ? (
            <motion.section key={filter} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} aria-label={filter}>
              <RowHeader title={`${filter} · ${filtered.length} screenings`} />
              {filter === "Live events" ? (
                <p className="px-12 text-ink-muted max-md:px-4">Live events from cinemas and creators are in <a href="/search?q=events" style={{ color: "var(--marquee)" }}>search</a>.</p>
              ) : (
                <div className="grid gap-4 px-12 max-md:px-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))" }}>
                  {filtered.map((s, k) => (
                    <motion.div key={s.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.03 }}>
                      <PosterCard sc={s} width={undefined} />
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.section>
          ) : (
            <motion.div key="rows" className="flex flex-col gap-10 md:gap-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <section aria-label="On now">
                <RowHeader href="/live" title={<span className="inline-flex items-center gap-2.5"><span className="h-[9px] w-[9px] animate-pulse rounded-full bg-velvet" />On now</span>} />
                <Lane label="On now">
                  {onNow.map((s) => (
                    <div role="listitem" key={s.id}>
                      <OnNowCard sc={s} />
                    </div>
                  ))}
                </Lane>
              </section>

              <Reveal as="section">
                <RowHeader title="Top 10 on Space today" />
                <Lane gap={4} label="Top 10">
                  {top.map((id, k) => {
                    const sc = screenings.find((s) => s.filmId === id && sessionState(s, now) !== "ended" && s.admission !== "private")!;
                    return (
                      <div role="listitem" key={id}>
                        <RankCard n={k + 1} film={films[id]} href={`/screenings/${sc.id}`} />
                      </div>
                    );
                  })}
                </Lane>
              </Reveal>

              <Reveal as="section">
                <RowHeader href="/schedule" linkLabel="Full schedule ›" title="Starting tonight">
                  <span style={{ font: "500 13px var(--font-sans)", color: "var(--ink-faint)", marginLeft: 8 }}>Times in WAT</span>
                </RowHeader>
                <Lane label="Starting tonight">
                  {tonight.map((s) => (
                    <div role="listitem" key={s.id}>
                      <PosterCard sc={s} />
                    </div>
                  ))}
                </Lane>
              </Reveal>

              <Reveal as="section">
                <RowHeader title="Browse by collection" />
                <Lane gap={12} label="Collections">
                  {collections.map((c) => (
                    <div role="listitem" key={c.id}>
                      <CollectionTile title={c.title} sub={c.sub} bg={c.bg} href={c.href ?? `/search?q=${encodeURIComponent(c.genre ?? c.title)}`} />
                    </div>
                  ))}
                </Lane>
              </Reveal>

              <Reveal as="section">
                <RowHeader href="/search?q=silent" title="Silent classics with live scores" />
                <Lane label="Silent classics">
                  {silent.map((s) => (
                    <div role="listitem" key={s.id}>
                      <PosterCard sc={s} showTime={false} meta={`${films[s.filmId].year} · ${sessionState(s, now) === "live" ? "Now" : `${relativeDay(s.startsAt, now)} ${fmtTime(s.startsAt)}`}`} />
                    </div>
                  ))}
                </Lane>
              </Reveal>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
