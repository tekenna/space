"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { Badge } from "@/components/ui/primitives";
import { OnNowCard, PosterCard } from "@/components/viewer/cards";
import { events } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { LOBBY_MS, screenings, sessionState } from "@/lib/data";

export function LiveView() {
  const now = useNow();
  const live = screenings.filter((s) => sessionState(s, now) === "live");
  const soon = screenings.filter((s) => s.admission !== "private" && s.startsAt > now && s.startsAt - now < LOBBY_MS * 8).sort((a, b) => a.startsAt - b.startsAt);
  const onAir = events.filter((e) => e.status === "on-air");
  return (
    <main className="page flex flex-col gap-10" style={{ paddingTop: 104 }}>
      <div className="flex flex-col gap-2">
        <span className="inline-flex items-center gap-2.5" style={{ font: "700 11px var(--font-sans)", letterSpacing: ".16em", textTransform: "uppercase", color: "var(--live)" }}>
          <span className="h-2 w-2 animate-pulse rounded-full bg-velvet" /> {live.length + onAir.length} rooms live
        </span>
        <h1 className="display text-[34px] md:text-[43px]">Live now</h1>
        <p className="m-0 max-w-[560px] text-ink-muted">Everyone watches from the same moment. Join late and you&apos;ll land where the room is.</p>
      </div>
      <section className="grid gap-6" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))" }}>
        {live.map((s, k) => (
          <motion.div key={s.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.06 }}>
            <OnNowCard sc={s} width={undefined} />
          </motion.div>
        ))}
        {onAir.map((e) => (
          <Link key={e.slug} href={`/events/${e.slug}`} className="sp-onnow" style={{ width: "auto" }}>
            <div className="sp-onnow__art">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={e.image} alt="" />
              <div className="sp-tile__tag"><Badge tone="live">On air</Badge></div>
            </div>
            <span className="sp-pcard__title" style={{ fontSize: 15 }}>{e.title}</span>
            <span className="sp-onnow__left">{e.org} · live event</span>
          </Link>
        ))}
      </section>
      {soon.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="m-0 text-[22px] font-bold">Starting soon</h2>
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))" }}>
            {soon.map((s) => (
              <PosterCard key={s.id} sc={s} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
