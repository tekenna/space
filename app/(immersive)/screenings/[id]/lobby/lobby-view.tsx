"use client";

import { ArrowLeft, Captions, CircleCheck, Volume2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { Popover, Slider } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Avatars, Countdown, Segmented, Tabs, Toggle } from "@/components/ui/primitives";
import { ChatList, Composer, Reactions } from "@/components/viewer/chat";
import { Logo } from "@/components/viewer/chrome";
import { AdmissionCard, stateIcons } from "@/components/viewer/states";
import { useNow } from "@/lib/clock";
import { LOBBY_MS, people, screeningById, sessionState } from "@/lib/data";
import { fmtTime } from "@/lib/format";
import { useRoom } from "@/lib/room";
import { useAdmission, useHydrated, useStore } from "@/lib/store";
import { useStateCard } from "@/components/viewer/state-dialog";

export function LobbyView({ id }: { id: string }) {
  const sc = screeningById(id);
  if (!sc) notFound();
  const router = useRouter();
  const now = useNow();
  const hydrated = useHydrated();
  const adm = useAdmission(id);
  const room = useRoom(sc, "lobby");
  const st = sessionState(sc, now);
  const [tab, setTab] = useState("everyone");
  const film = room.film;
  const friends = people.friends.slice(0, 4);
  const allowed = adm.admitted || sc.admission === "free";
  const region = useStore((s) => s.region);
  const regionCard = useStateCard("region", sc);
  const endedCard = useStateCard("ended", sc);

  useEffect(() => {
    if (st === "live" && allowed) router.replace(sc.admission === "private" ? `/rooms/${id}` : `/screenings/${id}/watch`);
  }, [st, allowed, router, id, sc.admission]);

  if (st === "ended")
    return (
      <Centered>
        <AdmissionCard {...endedCard} />
      </Centered>
    );
  if (hydrated && sc.regions && !sc.regions.includes(region))
    return (
      <Centered>
        <AdmissionCard {...regionCard} />
      </Centered>
    );
  if (hydrated && !allowed)
    return (
      <Centered>
        {sc.admission === "private" ? (
          <AdmissionCard tone="bad" icon={stateIcons.invite} title="This is a private screening" body="You need an invitation from the host to join. If you were invited, sign in with the email the invite was sent to." primary={{ label: "Switch account", onClick: () => router.push("/sign-in") }} secondary={{ label: "Browse screenings", onClick: () => router.push("/") }} />
        ) : sc.admission === "plan" ? (
          <AdmissionCard tone="warn" icon={stateIcons.limit} title="Included with Premiere" body={`${film.title} is a members screening. Upgrade to join tonight; tickets you've bought stay valid either way.`} primary={{ label: "Upgrade to Premiere", onClick: () => router.push(`/plans?s=${id}`) }} secondary={{ label: "Browse free screenings", onClick: () => router.push("/schedule") }} />
        ) : (
          <AdmissionCard tone="warn" icon={stateIcons.claim} title="You need a ticket for this lobby" body={`Get a seat for ${film.title} and you'll come straight back here.`} poster={film.poster} primary={{ label: "Get a ticket", onClick: () => router.push(`/screenings/${id}/checkout`) }} secondary={{ label: "See details", onClick: () => router.push(`/screenings/${id}`) }} />
        )}
      </Centered>
    );

  const lobbyAt = sc.startsAt - LOBBY_MS;
  const notYet = st === "scheduled";

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-black md:h-screen md:flex-row">
      { }
      <motion.img src={film.still ?? film.poster} alt="" className="absolute left-0 top-0 h-[420px] w-full object-cover md:h-full md:w-[calc(100%-360px)]" style={{ objectPosition: "40% 50%" }} animate={{ scale: [1, 1.05, 1] }} transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }} />
      <div className="absolute left-0 top-0 h-[420px] w-full md:h-full md:w-[calc(100%-360px)]" style={{ background: "radial-gradient(ellipse at 50% 40%,rgba(0,0,0,0),rgba(0,0,0,.7) 75%), linear-gradient(0deg,#000 2%,rgba(0,0,0,0) 40%)" }} />

      <section className="relative flex flex-1 flex-col">
        <header className="flex h-14 items-center gap-4 px-2 md:h-[72px] md:px-10">
          <span className="hidem"><Logo size={16} /></span>
          <Link href={`/screenings/${id}`} className="showm sp-btn sp-btn--ghost sp-btn--icon" aria-label="Leave lobby"><ArrowLeft className="sp-icon" /></Link>
          <span className="hidem h-[22px] w-px bg-[#4a4a4a]" />
          <span className="text-[14px] font-semibold text-ink-muted">{film.title} · Lobby</span>
          <span className="flex-1" />
          <span className="showm pr-3 text-[12px] text-ink-muted">{room.present} here</span>
          <ButtonLink href={`/screenings/${id}`} variant="ghost" size="sm" className="hidem">Leave lobby</ButtonLink>
        </header>

        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-5 pb-6 pt-16 text-center md:gap-6 md:pb-10 md:pt-0">
          <span className="showm" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 38, lineHeight: 1.05, letterSpacing: "-.025em" }}>{film.title}</span>
          <span className="sp-overline">{notYet ? "Lobby opens in" : `${film.title} begins in`}</span>
          <div className="hidem"><Countdown ms={(notYet ? lobbyAt : sc.startsAt) - now} size={132} hours={notYet && lobbyAt - now > 3600_000} /></div>
          <div className="showm"><Countdown ms={(notYet ? lobbyAt : sc.startsAt) - now} size={72} hours={notYet && lobbyAt - now > 3600_000} /></div>
          <span className="max-w-[520px] text-[13px] text-ink-muted md:text-[15px]">
            {notYet ? `The lobby opens at ${fmtTime(lobbyAt)}. Come back then to test your sound.` : `Starts at ${fmtTime(sc.startsAt)} for everyone. The film begins on time, even if you're still in the lobby.`}
          </span>
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-2 flex items-center gap-4 rounded-full px-5 py-3.5" style={{ background: "rgba(10,10,10,.7)", border: "1px solid rgba(245,245,241,.1)", backdropFilter: "blur(12px)" }}>
            <Avatars people={friends} more={Math.max(0, room.present - friends.length)} />
            <span className="text-[14px]">
              <b>
                <motion.span key={room.present} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }}>{room.present}</motion.span> in the lobby
              </b>{" "}
              <span className="text-ink-faint">· 3 friends</span>
            </span>
          </motion.div>
          <Link href={`/screenings/${id}/watch`} className="text-[12px] text-ink-faint">Preview: skip to showtime →</Link>
        </div>

        <Checks />
      </section>

      <aside className="relative flex h-[520px] w-full flex-none flex-col border-t border-line md:h-auto md:w-[360px] md:border-l md:border-t-0" style={{ background: "var(--surface-200)" }}>
        <div className="flex flex-col gap-3.5 px-[22px] pt-5">
          <div className="flex items-center justify-between">
            <b className="text-[16px]">Lobby chat</b>
            <span className="text-[12px] text-ink-faint">Be kind · <Link href="/help" style={{ color: "var(--ink-faint)" }}>Rules</Link></span>
          </div>
          <Tabs label="Lobby chat" value={tab} onChange={setTab} tabs={[{ value: "everyone", label: "Everyone" }, { value: "friends", label: "Friends (3)" }]} />
        </div>
        <ChatList messages={room.messages} friendsOnly={tab === "friends"} onReport={room.report} onMute={room.mute} />
        <div className="flex flex-col gap-2.5 px-[22px] pb-[22px]">
          <Reactions counts={room.counts} onReact={room.react} order={["👋", "🍿", "❤️", "🔥"]} />
          <Composer onSend={room.send} placeholder="Say hello to the room" />
        </div>
      </aside>
    </main>
  );
}

function Checks() {
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const [test, setTest] = useState(0);
  const [vol, setVol] = useState(80);
  const [chatSounds, setChatSounds] = useState(false);
  const ctx = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (test >= 100) return;
    const t = setTimeout(() => setTest((x) => Math.min(100, x + 7 + Math.random() * 12)), 120);
    return () => clearTimeout(t);
  }, [test]);

  const tone = () => {
    ctx.current ??= new AudioContext();
    const c = ctx.current;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.value = 440;
    g.gain.setValueAtTime(0, c.currentTime);
    g.gain.linearRampToValueAtTime((vol / 100) * 0.25, c.currentTime + 0.05);
    g.gain.linearRampToValueAtTime(0, c.currentTime + 0.9);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + 1);
    toast("Playing a test tone", { description: "If you heard it, you're set." });
  };

  const done = test >= 100;
  return (
    <div className="grid gap-3.5 px-4 pb-6 md:grid-cols-3 md:px-10 md:pb-8">
      <Check
        icon={
          <AnimatePresence mode="wait">
            {done ? (
              <motion.span key="ok" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 15 }}>
                <CircleCheck className="sp-icon" />
              </motion.span>
            ) : (
              <span className="sp-spinner" style={{ width: 18, height: 18, borderWidth: 2 }} />
            )}
          </AnimatePresence>
        }
        ok={done}
        title={done ? "Playback test passed" : "Testing playback…"}
        sub={done ? "HD · 1080p on your connection" : `${Math.round(test)}%`}
        action={<Button size="sm" onClick={tone} disabled={!done}>Play test tone</Button>}
      />
      <Check
        icon={<Captions className="sp-icon" />}
        title="Captions"
        sub={settings.captions ? `English · ${settings.captionSize === "L" ? "large" : settings.captionSize === "S" ? "small" : "medium"} text` : "Off"}
        action={
          <Popover.Root>
            <Popover.Trigger asChild><button type="button" className="sp-btn sp-btn--sm">Change</button></Popover.Trigger>
            <Popover.Portal>
              <Popover.Content side="top" sideOffset={8} className="sp-menu" style={{ zIndex: 70, padding: 16, gap: 14, width: 260 }}>
                <label className="flex items-center justify-between text-[14px]">Show captions <Toggle checked={settings.captions} onChange={(v) => setSetting("captions", v)} label="Show captions" /></label>
                <span className="eyebrow">Text size</span>
                <Segmented label="Caption size" value={settings.captionSize} onChange={(v) => setSetting("captionSize", v)} options={[{ value: "S", label: "Small" }, { value: "M", label: "Medium" }, { value: "L", label: "Large" }]} />
                <span className="rounded px-3 py-1.5 text-center" style={{ background: "rgba(0,0,0,.72)", fontSize: { S: 14, M: 17, L: 21 }[settings.captionSize] }}>(suspenseful music)</span>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        }
      />
      <Check
        icon={<Volume2 className="sp-icon" />}
        title="Film volume"
        sub={`${vol}% · chat sounds ${chatSounds ? "on" : "off"}`}
        action={
          <Popover.Root>
            <Popover.Trigger asChild><button type="button" className="sp-btn sp-btn--sm">Adjust</button></Popover.Trigger>
            <Popover.Portal>
              <Popover.Content side="top" sideOffset={8} className="sp-menu" style={{ zIndex: 70, padding: 16, gap: 14, width: 260 }}>
                <span className="eyebrow">Film volume · {vol}%</span>
                <Slider.Root className="relative flex h-5 touch-none select-none items-center" value={[vol]} max={100} onValueChange={([v]) => setVol(v)} aria-label="Film volume">
                  <Slider.Track className="sp-slider__track"><Slider.Range className="sp-slider__fill" /></Slider.Track>
                  <Slider.Thumb className="block h-4 w-4 rounded-full outline-none" style={{ background: "var(--ink)" }} />
                </Slider.Root>
                <label className="flex items-center justify-between text-[14px]">Chat sounds <Toggle checked={chatSounds} onChange={setChatSounds} label="Chat sounds" /></label>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        }
      />
    </div>
  );
}

function Check({ icon, title, sub, action, ok }: { icon: React.ReactNode; title: string; sub: string; action: React.ReactNode; ok?: boolean }) {
  return (
    <motion.div layout className="flex items-center gap-3.5 rounded-2xl border border-line px-[18px] py-4" style={{ background: "rgba(20,20,20,.85)" }}>
      <span className="grid h-10 w-10 flex-none place-items-center rounded-full" style={{ background: ok ? "var(--success-soft)" : "var(--surface-300)", color: ok ? "var(--success)" : "var(--ink)" }}>{icon}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-[14px]">{title}</b>
        <span className="text-[12px] text-ink-faint">{sub}</span>
      </div>
      {action}
    </motion.div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-[460px]">{children}</div>
    </main>
  );
}
