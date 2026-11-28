"use client";

import { ArrowLeft, Headphones, Mic, MicOff, MoreHorizontal, UserMinus, UserPlus, Video, VideoOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { Slider } from "radix-ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Menu, Modal } from "@/components/ui/overlays";
import { Avatar, Badge, Countdown, Field, Tabs, Toggle } from "@/components/ui/primitives";
import { ChatList, Composer, Reactions } from "@/components/viewer/chat";
import { Player } from "@/components/viewer/player";
import { AdmissionCard, stateIcons } from "@/components/viewer/states";
import { useNow } from "@/lib/clock";
import { films, sessionState, type Screening } from "@/lib/data";
import { fmtDay, fmtTime } from "@/lib/format";
import { useLocalMedia } from "@/lib/media";
import { reactionSet, useRoom } from "@/lib/room";
import { useScreening } from "@/lib/store";

type Guest = { id: string; name: string; full: string; initials: string; tone: string; mic: boolean; cam: boolean; speaking: boolean };

export function RoomView({ id }: { id: string }) {
  const base = useScreening(id);
  const now = useNow();
  const router = useRouter();
  const [preview, setPreview] = useState(false);
  const sc = useMemo<Screening | undefined>(() => (base && preview && sessionState(base, now) === "scheduled" ? { ...base, startsAt: now - 42 * 60_000 - 10_000 } : base), [base, preview]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!sc)
    return (
      <main className="grid min-h-screen place-items-center p-4">
        <div className="w-full max-w-[460px]">
          <AdmissionCard tone="bad" icon={stateIcons.invite} title="This room doesn't exist" body="The host may have cancelled it, or the link is wrong." primary={{ label: "Browse screenings", onClick: () => router.push("/") }} />
        </div>
      </main>
    );

  const st = sessionState(sc, now);
  if (st === "scheduled" || st === "lobby")
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={films[sc.filmId].still ?? films[sc.filmId].poster} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="relative flex flex-col items-center gap-5 text-center">
          <Badge tone="private">Private</Badge>
          <h1 className="display text-[40px] md:text-[56px]">{films[sc.filmId].title}</h1>
          <span className="text-ink-muted">{fmtDay(sc.startsAt)} · {fmtTime(sc.startsAt)} · {sc.host === "Ada" ? "You're hosting" : `Hosted by ${sc.host}`}</span>
          <Countdown ms={sc.startsAt - now} size={64} hours={sc.startsAt - now > 3600_000} />
          <div className="flex gap-2.5">
            <Button variant="primary" onClick={() => setPreview(true)}>Preview the room</Button>
            {sc.host === "Ada" && <Button onClick={() => router.push(`/host/${sc.id}`)}>Manage invites</Button>}
          </div>
          <span className="text-[12px] text-ink-faint">The show starts at the scheduled time, even if the host isn&apos;t here.</span>
        </div>
      </main>
    );
  if (st === "ended") return <Redirect to={`/screenings/${sc.id}/ended`} />;
  return <LiveRoom sc={sc} />;
}

function Redirect({ to }: { to: string }) {
  const router = useRouter();
  useEffect(() => router.replace(to), [router, to]);
  return null;
}

function LiveRoom({ sc }: { sc: Screening }) {
  const film = films[sc.filmId];
  const router = useRouter();
  const isHost = sc.host === "Ada";
  const room = useRoom(sc, "private");
  const media = useLocalMedia();
  const [tab, setTab] = useState(isHost ? "people" : "chat");
  const [voices, setVoices] = useState(55);
  const [audioOnly, setAudioOnly] = useState(false);
  const [settings, setSettings] = useState({ chat: true, voice: true, cameras: false });
  const [waiting, setWaiting] = useState<string | null>("Chidi");
  const [invite, setInvite] = useState(false);
  const [guests, setGuests] = useState<Guest[]>(() =>
    (isHost
      ? [["TK", "Tolu", "Tolu Kehinde", "a2"], ["ZB", "Zainab", "Zainab Bello", "a3"], ["IE", "Ifeoma", "Ifeoma Eze", "a4"], ["FN", "Femi", "Femi N.", "a5"]]
      : [["TK", "Tolu", "Tolu Kehinde", "a2"], ["ZB", "Zainab", "Zainab Bello", "a3"], ["IE", "Ifeoma", "Ifeoma Eze", "a4"]]
    ).map(([initials, name, full, tone], i) => ({ id: initials, initials, name, full, tone, mic: i === 0, cam: name === "Femi", speaking: false })),
  );
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video.current) video.current.srcObject = media.stream;
  }, [media.stream, media.cam]);
  useEffect(() => {
    if (media.error) toast.error(media.error);
  }, [media.error]);

  // Simulated speaking indicators for guests with mics on
  useEffect(() => {
    const t = setInterval(() => setGuests((g) => g.map((x) => ({ ...x, speaking: x.mic && Math.random() < 0.45 }))), 900);
    return () => clearInterval(t);
  }, []);

  const hostName = isHost ? "Ada" : sc.host ?? "Host";
  const title = `${hostName}'s Friday film club`;
  const selfSpeaking = media.mic && media.level > 0.12;
  const act = (gid: string, fn: (g: Guest) => Guest | null, msg: string) => {
    setGuests((gs) => gs.flatMap((g) => (g.id === gid ? (fn(g) ? [fn(g)!] : []) : [g])));
    toast(msg);
  };

  return (
    <main className="flex min-h-screen flex-col bg-black md:h-screen md:flex-row">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-[52px] items-center gap-3 px-2 md:h-16 md:px-5">
          <button type="button" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label="Leave room" onClick={() => router.push(isHost ? "/account" : "/")}>
            <ArrowLeft className="sp-icon" />
          </button>
          <div className="flex min-w-0 flex-1 flex-col">
            <b className="truncate text-[14px] md:text-[16px]">{title}</b>
            <span className="truncate text-[11px] text-ink-faint md:text-[12px]">Private · {film.title} · {guests.length + 1} of 10 guests here</span>
          </div>
          <Badge tone="private">Private</Badge>
          {isHost && (
            <Button size="sm" onClick={() => setInvite(true)} className="hidem">
              <UserPlus className="sp-icon" />
              Invite
            </Button>
          )}
        </header>

        <div className="relative flex aspect-video w-full md:aspect-auto md:min-h-0 md:flex-1">
          {audioOnly ? (
            <div className="grid flex-1 place-items-center" style={{ background: "#0a0a0a" }}>
              <div className="flex flex-col items-center gap-3 text-center">
                <Headphones className="sp-icon" style={{ width: 40, height: 40, color: "var(--marquee)" }} />
                <b>Audio only</b>
                <span className="max-w-[300px] text-[13px] text-ink-muted">The picture is paused to save data. You&apos;re still in sync with the room.</span>
                <Button size="sm" onClick={() => setAudioOnly(false)}>Show the film</Button>
              </div>
            </div>
          ) : (
            <Player sc={sc} subtitle={`Private room · ${guests.length + 1} here`} badge={<Badge tone="private">Private</Badge>} floating={room.floating} onLeave={() => router.push("/")} canPause={false} />
          )}
        </div>

        {/* participant tiles */}
        <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 py-3 md:px-5">
          <Tile name={isHost ? "Ada · host" : "You"} initials="AO" tone="a1" mic={media.mic} speaking={selfSpeaking} level={media.level}>
            {media.cam && <video ref={video} autoPlay muted playsInline className="absolute inset-0 h-full w-full object-cover" style={{ transform: "scaleX(-1)" }} />}
          </Tile>
          {guests.map((g) => (
            <Tile key={g.id} name={g.name + (!isHost && g.name === hostName ? " · host" : "")} initials={g.initials} tone={g.tone} mic={g.mic} speaking={g.speaking} cam={g.cam} />
          ))}
        </div>

        {/* controls */}
        <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 md:px-5" style={{ background: "#0a0a0a" }}>
          <motion.button type="button" whileTap={{ scale: 0.9 }} className="sp-round" style={{ width: 48, height: 48, ...(media.mic ? { background: "var(--ink)", color: "#000", borderColor: "var(--ink)" } : {}) }} aria-label={media.mic ? "Mute microphone" : "Turn microphone on"} aria-pressed={media.mic} onClick={() => settings.voice || isHost ? media.setMic(!media.mic) : toast("The host turned off guest voice")}>
            {media.mic ? <Mic className="sp-icon" /> : <MicOff className="sp-icon" />}
          </motion.button>
          <motion.button type="button" whileTap={{ scale: 0.9 }} className="sp-round" style={{ width: 48, height: 48, ...(media.cam ? { background: "var(--ink)", color: "#000", borderColor: "var(--ink)" } : {}) }} aria-label={media.cam ? "Turn camera off" : "Turn camera on"} aria-pressed={media.cam} onClick={() => settings.cameras || isHost ? media.setCam(!media.cam) : toast("The host turned off guest cameras")}>
            {media.cam ? <Video className="sp-icon" /> : <VideoOff className="sp-icon" />}
          </motion.button>
          <div className="flex min-w-[220px] flex-1 items-center gap-3 text-[11px] text-ink-muted md:max-w-[420px]">
            <span>Film</span>
            <MiniSlider label="Film volume" value={80} />
            <span>Voices</span>
            <MiniSlider label="Voices volume" value={voices} onChange={setVoices} />
          </div>
          <span className="flex-1" />
          <Reactions counts={{}} onReact={room.react} order={["🔥", "😱"]} />
          <Button variant={audioOnly ? "primary" : "ghost"} onClick={() => setAudioOnly(!audioOnly)}>
            <Headphones className="sp-icon" />
            Audio only
          </Button>
        </div>
      </section>

      <aside className="flex min-h-[460px] w-full flex-none flex-col border-l border-line md:w-[380px]" style={{ background: "var(--surface-200)" }}>
        <div className="px-[22px] pt-5">
          <Tabs label="Room panel" value={tab} onChange={setTab} tabs={[{ value: "chat", label: "Chat" }, { value: "people", label: `People · ${guests.length + 1}` }, ...(isHost ? [{ value: "room", label: "Room" }] : [])]} />
        </div>
        {tab === "chat" ? (
          <>
            <ChatList messages={room.messages} onReport={room.report} onMute={room.mute} />
            <div className="flex flex-col gap-2.5 px-[22px] pb-[22px]">
              <Reactions counts={room.counts} onReact={room.react} order={reactionSet.slice(0, 4)} />
              <Composer onSend={room.send} placeholder={settings.chat ? "Message the room" : "Chat is off"} disabled={!settings.chat} />
            </div>
          </>
        ) : tab === "people" ? (
          <div className="flex flex-col gap-1 overflow-y-auto px-[22px] py-4">
            <Person name={isHost ? "Ada (you)" : "You"} initials="AO" tone="a1" sub={isHost ? "Host" : media.mic ? "Mic on" : "Muted"} mic={media.mic} />
            <AnimatePresence initial={false}>
              {guests.map((g) => (
                <motion.div key={g.id} layout initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20, height: 0 }}>
                  <Person
                    name={g.full}
                    initials={g.initials}
                    tone={g.tone}
                    sub={g.speaking ? "Speaking" : g.cam ? "Camera on" : g.mic ? "Mic on" : "Muted"}
                    mic={g.mic}
                    speaking={g.speaking}
                    actions={
                      isHost ? (
                        <Menu
                          trigger={
                            <button type="button" className="sp-btn sp-btn--ghost sp-btn--icon" style={{ width: 36, height: 36 }} aria-label={`Actions for ${g.full}`}>
                              <MoreHorizontal className="sp-icon" />
                            </button>
                          }
                          items={[
                            { label: `Mute ${g.name} for everyone`, icon: <MicOff className="sp-icon" />, onSelect: () => act(g.id, (x) => ({ ...x, mic: false, speaking: false }), `${g.name} is muted`) },
                            { label: "Turn off camera", icon: <VideoOff className="sp-icon" />, onSelect: () => act(g.id, (x) => ({ ...x, cam: false }), `${g.name}'s camera is off`) },
                            "separator",
                            { label: "Remove from room", icon: <UserMinus className="sp-icon" />, danger: true, onSelect: () => act(g.id, () => null, `${g.name} was removed`) },
                          ]}
                        />
                      ) : undefined
                    }
                  />
                </motion.div>
              ))}
            </AnimatePresence>
            <AnimatePresence>
              {isHost && waiting && (
                <motion.div className="mt-3 flex items-center gap-3 rounded-lg p-3" style={{ background: "var(--marquee-soft)" }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}>
                  <span className="sp-avatar sp-avatar__more">?</span>
                  <div className="flex flex-1 flex-col"><b className="text-[14px]">{waiting} is waiting</b><span className="text-[12px] text-ink-faint">Invited · joined late</span></div>
                  <Button size="sm" variant="primary" onClick={() => { setGuests((g) => [...g, { id: "CN", initials: "CN", name: waiting, full: "Chidi Nwosu", tone: "a3", mic: false, cam: false, speaking: false }]); toast(`${waiting} joined the room`); setWaiting(null); }}>Let in</Button>
                </motion.div>
              )}
            </AnimatePresence>
            <span className="mt-4 text-[12px] text-ink-faint">Everyone joins with mic and camera off. Screen sharing is off in rooms.</span>
          </div>
        ) : (
          <div className="flex flex-col gap-4 px-[22px] py-5">
            <span className="eyebrow">Room settings</span>
            {(
              [
                ["chat", "Chat & reactions"],
                ["voice", "Guests can use voice"],
                ["cameras", "Guests can turn on cameras"],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="flex items-center justify-between text-[14px]">
                {l}
                <Toggle checked={settings[k]} onChange={(v) => { setSettings((s) => ({ ...s, [k]: v })); toast(`${l} ${v ? "on" : "off"}`); }} label={l} />
              </label>
            ))}
            <span className="text-[12px] text-ink-faint">The film keeps time with the schedule. Guests can&apos;t seek or pause.</span>
          </div>
        )}
      </aside>

      <Modal open={invite} onOpenChange={setInvite} title="Invite someone" description="They'll get a link that only works for their email. 4 guest places left." footer={<Button variant="primary" onClick={() => { setInvite(false); toast.success("Invite sent"); }}>Send invite</Button>}>
        <Field label="Email" style={{ marginTop: 16 }}>
          <input className="sp-input" type="email" placeholder="name@example.com" />
        </Field>
      </Modal>
    </main>
  );
}

function Tile({ name, initials, tone, mic, speaking, cam, level = 0, children }: { name: string; initials: string; tone: string; mic: boolean; speaking: boolean; cam?: boolean; level?: number; children?: React.ReactNode }) {
  return (
    <motion.div
      layout
      className="relative flex h-[104px] w-[132px] flex-none flex-col items-center justify-center gap-2 overflow-hidden rounded-lg"
      style={{ background: cam ? "linear-gradient(135deg,#2c2140,#1f1f1f)" : "var(--surface-300)" }}
      animate={{ boxShadow: speaking ? `inset 0 0 0 ${2 + Math.min(2, level * 4)}px #5cc28a` : "inset 0 0 0 0px #5cc28a" }}
    >
      {children}
      {!children && <span className={`sp-avatar sp-avatar--lg ${tone}`}>{initials}</span>}
      <span className="absolute bottom-1.5 left-2 right-7 truncate text-[11px] font-semibold" style={{ textShadow: "0 1px 4px #000" }}>{name}</span>
      <span className="absolute bottom-1.5 right-2" style={{ color: mic ? "var(--success)" : "var(--live)" }}>
        {mic ? <Mic className="sp-icon" style={{ width: 14, height: 14 }} /> : <MicOff className="sp-icon" style={{ width: 14, height: 14 }} />}
      </span>
    </motion.div>
  );
}

function Person({ name, initials, tone, sub, mic, speaking, actions }: { name: string; initials: string; tone: string; sub: string; mic: boolean; speaking?: boolean; actions?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Avatar initials={initials} tone={tone} style={speaking ? { boxShadow: "0 0 0 2px #141414, 0 0 0 4px var(--success)" } : undefined} />
      <div className="flex min-w-0 flex-1 flex-col">
        <b className="truncate text-[14px]">{name}</b>
        <span className="text-[12px]" style={{ color: speaking ? "var(--success)" : "var(--ink-faint)" }}>{sub}</span>
      </div>
      <span style={{ color: mic ? "var(--success)" : "var(--ink-faint)" }}>{mic ? <Mic className="sp-icon" style={{ width: 16, height: 16 }} /> : <MicOff className="sp-icon" style={{ width: 16, height: 16 }} />}</span>
      {actions}
    </div>
  );
}

function MiniSlider({ value, onChange, label }: { value: number; onChange?: (v: number) => void; label: string }) {
  const [v, setV] = useState(value);
  return (
    <Slider.Root className="relative flex h-5 flex-1 touch-none select-none items-center" value={[v]} max={100} onValueChange={([x]) => { setV(x); onChange?.(x); }} aria-label={label}>
      <Slider.Track className="sp-slider__track"><Slider.Range className="sp-slider__fill" /></Slider.Track>
      <Slider.Thumb className="block h-4 w-4 rounded-full outline-none" style={{ background: "var(--ink)", boxShadow: "0 1px 4px rgba(0,0,0,.6)" }} />
    </Slider.Root>
  );
}
