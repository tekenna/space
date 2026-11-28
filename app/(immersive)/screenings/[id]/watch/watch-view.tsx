"use client";

import { motion } from "motion/react";
import { notFound, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/overlays";
import { Button } from "@/components/ui/button";
import { Avatar, Badge, Rating, Tabs } from "@/components/ui/primitives";
import { ChatList, Composer, Reactions } from "@/components/viewer/chat";
import { Player } from "@/components/viewer/player";
import { AdmissionCard, stateIcons } from "@/components/viewer/states";
import { useNow } from "@/lib/clock";
import { films, people, screeningById, sessionState } from "@/lib/data";
import { fmtTime, runtime } from "@/lib/format";
import { useRoom } from "@/lib/room";
import { useAdmission, useHydrated, useStore, useTicketFor } from "@/lib/store";
import { showState, useStateCard } from "@/components/viewer/state-dialog";

export function WatchView({ id }: { id: string }) {
  const sc = screeningById(id);
  if (!sc) notFound();
  const film = films[sc.filmId];
  const router = useRouter();
  const now = useNow();
  const hydrated = useHydrated();
  const adm = useAdmission(id);
  const ticket = useTicketFor(id);
  const room = useRoom(sc, "live");
  const [tab, setTab] = useState("chat");
  const [leave, setLeave] = useState(false);
  const st = sessionState(sc, now);
  const allowed = adm.admitted || sc.admission === "free";
  const region = useStore((s) => s.region);
  const planEnding = useStore((s) => s.plan === "premiere" && s.planCancelled);
  const removedCard = useStateCard("removed", sc);
  const regionCard = useStateCard("region", sc);
  const blocked = !!sc.regions && !sc.regions.includes(region);

  // A cancelled Premiere period ends at the next boundary, but the viewer may finish the film (PRD §3)
  useEffect(() => {
    if (hydrated && planEnding && adm.reason === "plan") showState("plan-ending", id);
  }, [hydrated, planEnding, adm.reason, id]);

  useEffect(() => {
    if (st === "ended") router.replace(`/screenings/${id}/ended`);
  }, [st, router, id]);

  if (st === "scheduled" || st === "lobby")
    return (
      <main className="grid min-h-screen place-items-center p-4">
        <div className="w-full max-w-[460px]">
          <AdmissionCard tone="idle" icon={stateIcons.waitlist} title={`${film.title} hasn't started yet`} body={`It starts at ${fmtTime(sc.startsAt)} for everyone. The lobby opens 15 minutes before.`} poster={film.poster} primary={{ label: "Go to the lobby", onClick: () => router.push(`/screenings/${id}/lobby`) }} secondary={{ label: "Back", onClick: () => router.back() }} />
        </div>
      </main>
    );
  if (hydrated && blocked)
    return (
      <main className="grid min-h-screen place-items-center p-4">
        <div className="w-full max-w-[460px]"><AdmissionCard {...regionCard} /></div>
      </main>
    );
  if (hydrated && !allowed)
    return (
      <main className="grid min-h-screen place-items-center p-4">
        <div className="w-full max-w-[460px]">
          <AdmissionCard tone="warn" icon={stateIcons.claim} title="Get a ticket to join" body={`${film.title} is playing now. Buy a ticket and you'll join at the current moment.`} poster={film.poster} primary={{ label: "Buy ticket", onClick: () => router.push(`/screenings/${id}/checkout`) }} secondary={{ label: "Browse free screenings", onClick: () => router.push("/schedule") }} />
        </div>
      </main>
    );

  const revoked = room.removed
    ? removedCard
    : ticket?.status === "refunded"
      ? { title: "Your access to this screening ended", body: "Your ticket was refunded at your request, so playback has stopped. Chat and reactions are closed for you.", primary: { label: "Browse other screenings", onClick: () => router.push("/") } }
      : null;

  return (
    <main className="flex min-h-screen flex-col bg-black md:h-screen md:flex-row">
      <div className="relative flex aspect-video w-full md:aspect-auto md:flex-1">
        <Player sc={sc} subtitle={`${sc.label.split(" · ")[0]} · ${fmtTime(sc.startsAt)} · ${room.present} watching`} floating={room.floating} onLeave={() => setLeave(true)} revoked={revoked} />
      </div>
      <aside className="flex min-h-[420px] w-full flex-1 flex-none flex-col border-l border-line md:w-[380px] md:flex-none" style={{ background: "var(--surface-200)" }}>
        <div className="px-[22px] pt-5">
          <Tabs label="Room" value={tab} onChange={setTab} tabs={[{ value: "chat", label: "Chat" }, { value: "people", label: `People · ${room.present}` }, { value: "about", label: "About" }]} />
        </div>
        {tab === "chat" ? (
          <>
            <ChatList messages={room.messages} onReport={room.report} onMute={room.mute} />
            <div className="flex flex-col gap-2.5 px-[22px] pb-[22px]">
              <Reactions counts={room.counts} onReact={room.react} order={["😭", "❤️", "😮", "👏"]} />
              <Composer onSend={room.send} placeholder={room.removed ? "You were removed from this room" : "Message the room"} disabled={room.removed} />
              <span className="text-[11px] text-ink-faint">Messages show the film time so late arrivals know what you mean.</span>
            </div>
          </>
        ) : tab === "people" ? (
          <motion.div className="flex flex-col gap-3 overflow-y-auto px-[22px] py-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <span className="eyebrow">Friends here</span>
            {people.friends.slice(0, 3).map((f) => (
              <div key={f.initials} className="flex items-center gap-3">
                <Avatar initials={f.initials} tone={f.tone} />
                <span className="flex-1 text-[14px] font-semibold">{f.first}</span>
                <span className="sp-synced" style={{ fontSize: 11 }}>Watching</span>
              </div>
            ))}
            <span className="eyebrow mt-3">Everyone else</span>
            <span className="text-[14px] text-ink-muted">{room.present - 3} people are watching. Names are hidden in public screenings.</span>
          </motion.div>
        ) : (
          <motion.div className="flex flex-col gap-3 overflow-y-auto px-[22px] py-5 text-[14px] leading-[21px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={film.poster} alt="" className="w-[110px] rounded-md" />
            <b style={{ font: "700 22px var(--font-display)" }}>{film.title}</b>
            <div className="flex items-center gap-2 text-ink-muted"><span>{film.year}</span><Rating>{film.rating}</Rating><span>{runtime(film.runtime)}</span></div>
            <p className="m-0 text-ink-muted">{film.synopsis}</p>
            <span><span className="text-ink-faint">Director:</span> {film.director}</span>
            {sc.liveScore && <Badge tone="premium">Live score</Badge>}
          </motion.div>
        )}
      </aside>

      <Modal open={leave} onOpenChange={setLeave} title="Leave the room?" description="The film keeps playing for everyone else. You can come back until the credits." footer={<><Button onClick={() => setLeave(false)}>Stay</Button><Button variant="primary" onClick={() => router.push("/")}>Leave</Button></>} />
    </main>
  );
}
