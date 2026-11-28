"use client";

import { ArrowLeft, Captions, CaptionsOff, Lock, Maximize, Minimize, Pause, Play, Settings2, Volume1, Volume2, VolumeX, WifiOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Slider } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Menu } from "@/components/ui/overlays";
import { Badge, Tip } from "@/components/ui/primitives";
import { FloatingLayer } from "@/components/viewer/chat";
import { films, type Screening } from "@/lib/data";
import { timecode } from "@/lib/format";
import { useOnline, usePlayhead } from "@/lib/room";
import { supportsPlayback, useStateCard } from "@/components/viewer/state-dialog";
import { useStore } from "@/lib/store";

const captionLines = ["(suspenseful music)", "Do you know what I'd like?", "I'd like to know who you really are.", "(distant traffic)", "There's nothing to be afraid of.", "(door creaks)", "Then why are you whispering?", "(music swells)"];
const DEMO_HLS = process.env.NEXT_PUBLIC_DEMO_HLS;

export type PlayerProps = {
  sc: Screening;
  subtitle: string;
  badge?: React.ReactNode;
  floating: { id: string; emoji: string; x: number }[];
  onLeave: () => void;
  revoked?: { title: React.ReactNode; body: React.ReactNode; primary?: { label: React.ReactNode; onClick?: () => void }; secondary?: { label: React.ReactNode; onClick?: () => void } } | null;
  canPause?: boolean;
  children?: React.ReactNode; // extra overlay (e.g. private-room tiles)
};

export function Player({ sc, subtitle, badge, floating, onLeave, revoked: revokedProp, canPause = false, children }: PlayerProps) {
  let revoked = revokedProp;
  const film = films[sc.filmId];
  const { position, duration, pct } = usePlayhead(sc);
  const online = useOnline();
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const [started, setStarted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const [sync, setSync] = useState<"synced" | "catching">("synced");
  const [chrome, setChrome] = useState(true);
  const [full, setFull] = useState(false);
  const [paused, setPaused] = useState(false);
  const [canPlay, setCanPlay] = useState(true);
  const deviceCard = useStateCard("device");
  // Browsers without MSE or native HLS can't play adaptive streams; checked once on mount
  useEffect(() => {
    const ok = supportsPlayback();
    if (!ok) setCanPlay(false); // eslint-disable-line react-hooks/set-state-in-effect
  }, []);
  revoked = revoked ?? (canPlay ? null : deviceCard);
  const root = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Real HLS when a demo stream is configured: seek to the canonical playhead, correct drift > 2 s
  useEffect(() => {
    if (!DEMO_HLS || !started || !video.current) return;
    let hls: { destroy: () => void } | undefined;
    const el = video.current;
    (async () => {
      const { default: Hls } = await import("hls.js");
      if (Hls.isSupported()) {
        const h = new Hls();
        h.loadSource(DEMO_HLS);
        h.attachMedia(el);
        hls = h;
      } else el.src = DEMO_HLS;
      el.currentTime = (Date.now() % 600_000) / 1000;
      el.play().catch(() => {});
    })();
    return () => hls?.destroy();
  }, [started]);

  useEffect(() => {
    if (video.current) {
      video.current.volume = volume / 100;
      video.current.muted = muted;
    }
  }, [volume, muted]);

  // Occasional drift correction (simulated): the pill turns amber, then back
  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => {
      if (Math.random() < 0.25) {
        setSync("catching");
        setTimeout(() => setSync("synced"), 1600);
      }
    }, 14000);
    return () => clearInterval(t);
  }, [started]);

  const wake = useCallback(() => {
    setChrome(true);
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setChrome(false), 3200);
  }, []);
  useEffect(() => () => clearTimeout(idle.current), []);

  const toggleFull = useCallback(async () => {
    if (!document.fullscreenElement) await root.current?.requestFullscreen().catch(() => {});
    else await document.exitFullscreen().catch(() => {});
  }, []);
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", f);
    return () => document.removeEventListener("fullscreenchange", f);
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return;
      if (e.key === "f") toggleFull();
      if (e.key === "c") setSetting("captions", !settings.captions);
      if (e.key === "m") setMuted((m) => !m);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [toggleFull, setSetting, settings.captions]);

  const start = () => {
    setStarted(true);
    wake();
    if (position > 30_000) toast(`You joined at ${timecode(position)}, where the room is`, { duration: 4000 });
  };

  const caption = captionLines[Math.floor(position / 6000) % captionLines.length];
  const VolIcon = muted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
  const capSize = { S: 18, M: 22, L: 28 }[settings.captionSize];

  return (
    <div ref={root} className="relative flex h-full min-h-[260px] flex-1 items-center overflow-hidden bg-black" onMouseMove={wake} onTouchStart={wake} style={{ cursor: chrome ? "default" : "none" }}>
      {DEMO_HLS && started ? (
        <video ref={video} className="block h-full w-full object-contain" playsInline aria-label={`${film.title}`} />
      ) : (
        <motion.img
          src={film.still ?? film.poster}
          alt={`${film.title}, film still`}
          className="block w-full object-cover"
          style={{ aspectRatio: "16/9", filter: !started ? "brightness(.55)" : paused ? "brightness(.7)" : undefined }}
          animate={started && !paused ? { scale: [1, 1.07, 1.02, 1], x: ["0%", "-1.5%", "1%", "0%"], y: ["0%", "1%", "-0.5%", "0%"] } : { scale: 1 }}
          transition={{ duration: 48, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      {children}

      {started && settings.captions && (
        <div className="pointer-events-none absolute inset-x-0 text-center" style={{ bottom: chrome ? 170 : 72, transition: "bottom .3s" }}>
          <AnimatePresence mode="wait">
            <motion.span key={caption} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} style={{ display: "inline-block", padding: "6px 14px", background: "rgba(0,0,0,.72)", borderRadius: 6, fontSize: capSize, lineHeight: 1.35, fontWeight: 500 }}>
              {caption}
            </motion.span>
          </AnimatePresence>
        </div>
      )}
      <FloatingLayer items={floating} />

      {/* top bar */}
      <motion.div initial={false} animate={{ opacity: chrome || !started ? 1 : 0, y: chrome || !started ? 0 : -12 }} className="absolute inset-x-0 top-0 flex h-[120px] items-start gap-4 px-4 py-5 md:px-7 md:py-6" style={{ background: "linear-gradient(180deg,rgba(0,0,0,.9),rgba(0,0,0,0))", boxSizing: "border-box" }}>
        <button type="button" className="sp-btn sp-btn--glass sp-btn--icon" aria-label="Leave screening" onClick={onLeave}>
          <ArrowLeft className="sp-icon" />
        </button>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="truncate" style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 21, lineHeight: 1.05, letterSpacing: "-.025em" }}>{film.title}</span>
          <span className="truncate text-[13px] text-ink-muted">{subtitle}</span>
        </div>
        <span className="flex-1" />
        {badge ?? <Badge tone="live">Now showing</Badge>}
      </motion.div>

      {/* controls */}
      <motion.div initial={false} animate={{ opacity: chrome ? 1 : 0, y: chrome ? 0 : 16 }} transition={{ duration: 0.25 }} className="sp-player-bar absolute inset-x-0 bottom-0" style={{ padding: "28px 16px 20px", pointerEvents: chrome ? "auto" : "none" }}>
        <div className="sp-progress" role="progressbar" aria-label="Film progress" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <div className="sp-progress__fill" style={{ width: `${pct}%`, transition: "width 1s linear" }} />
          <div className="sp-progress__head" style={{ left: `${pct}%`, transition: "left 1s linear" }} />
        </div>
        <div className="sp-player-row flex-wrap">
          <AnimatePresence mode="wait">
            <motion.span key={sync} className="sp-synced" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={sync === "catching" ? { color: "#f0c04a" } : undefined}>
              {sync === "synced" ? "In sync with the room" : "Catching up…"}
            </motion.span>
          </AnimatePresence>
          <span className="sp-mono text-[13px] text-ink-muted">
            {timecode(position)} / {timecode(duration)}
          </span>
          <span className="sp-grow" />
          {canPause ? (
            <Button variant="ghost" icon aria-label={paused ? "Resume for everyone" : "Pause for everyone"} onClick={() => { setPaused(!paused); toast(paused ? "Resumed for everyone" : "Paused for everyone"); }}>
              {paused ? <Play className="sp-icon" /> : <Pause className="sp-icon" />}
            </Button>
          ) : (
            <Tip content="Public screenings can't be paused">
              <span className="hidem inline-flex h-11 w-11 items-center justify-center text-ink-faint" tabIndex={0} aria-label="Pause unavailable in shared screenings">
                <Lock className="sp-icon" style={{ width: 16, height: 16 }} />
              </span>
            </Tip>
          )}
          <div className="flex h-10 items-center gap-2.5 rounded-full px-3.5" style={{ background: "rgba(245,245,241,.08)" }}>
            <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? "Unmute film" : "Mute film"} style={{ background: "none", border: 0, color: "var(--ink)", cursor: "pointer", display: "grid" }}>
              <VolIcon className="sp-icon" />
            </button>
            <span className="hidem text-[12px] text-ink-muted">Film</span>
            <Slider.Root className="relative flex h-5 w-[90px] touch-none select-none items-center" value={[muted ? 0 : volume]} max={100} step={1} onValueChange={([v]) => { setVolume(v); setMuted(v === 0); }} aria-label="Film volume">
              <Slider.Track className="relative h-1 grow rounded-sm" style={{ background: "rgba(245,245,241,.2)" }}>
                <Slider.Range className="absolute h-full rounded-sm" style={{ background: "var(--ink)" }} />
              </Slider.Track>
              <Slider.Thumb className="block h-3.5 w-3.5 rounded-full outline-none focus-visible:shadow-[var(--focus-ring)]" style={{ background: "var(--ink)" }} />
            </Slider.Root>
          </div>
          <Button variant="ghost" icon aria-label={settings.captions ? "Captions on" : "Captions off"} aria-pressed={settings.captions} onClick={() => setSetting("captions", !settings.captions)}>
            {settings.captions ? <Captions className="sp-icon" /> : <CaptionsOff className="sp-icon" />}
          </Button>
          <Menu
            trigger={
              <button type="button" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label={`Quality: ${settings.quality}`}>
                <Settings2 className="sp-icon" />
              </button>
            }
            items={[
              ...(["auto", "1080p", "720p", "480p"] as const).map((q) => ({ label: q === "auto" ? "Auto · 1080p" : q, kbd: settings.quality === q ? "✓" : undefined, onSelect: () => setSetting("quality", q) })),
              "separator" as const,
              ...(["S", "M", "L"] as const).map((s) => ({ label: `Caption size ${s}`, kbd: settings.captionSize === s ? "✓" : undefined, onSelect: () => setSetting("captionSize", s) })),
            ]}
          />
          <Button variant="ghost" icon aria-label={full ? "Exit full screen" : "Full screen"} onClick={toggleFull}>
            {full ? <Minimize className="sp-icon" /> : <Maximize className="sp-icon" />}
          </Button>
        </div>
        {!canPause && <span className="hidem text-[11px] text-ink-faint">Shared screening: the film plays for everyone at once, so there&apos;s no pause or rewind.</span>}
      </motion.div>

      {/* tap to start */}
      <AnimatePresence>
        {!started && !revoked && (
          <motion.div className="absolute inset-0 grid place-items-center" style={{ background: "radial-gradient(ellipse at center,rgba(0,0,0,.2),rgba(0,0,0,.75))" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.04 }}>
            <div className="flex flex-col items-center gap-3.5 text-center">
              <motion.button type="button" onClick={start} className="sp-round sp-round--fill" aria-label="Start playback" style={{ width: 84, height: 84 }} whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.94 }} animate={{ boxShadow: ["0 0 0 0 rgba(245,245,241,.4)", "0 0 0 22px rgba(245,245,241,0)"] }} transition={{ boxShadow: { duration: 1.6, repeat: Infinity } }}>
                <Play className="sp-icon" style={{ width: 34, height: 34, fill: "#000", stroke: "#000", marginLeft: 4 }} />
              </motion.button>
              <span style={{ font: "700 24px var(--font-display)", letterSpacing: "-.02em" }}>{position < 60_000 ? `${film.title} is starting` : `${film.title} is playing`}</span>
              <span className="max-w-[340px] text-[14px] text-ink-muted">{position < 60_000 ? "Tap to start. Your browser needs one click before it plays sound." : `Tap to join at ${timecode(position)}, where the room is.`}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* reconnecting */}
      <AnimatePresence>
        {!online && started && (
          <motion.div className="absolute inset-0 grid place-items-center" style={{ background: "rgba(0,0,0,.78)", backdropFilter: "blur(4px)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex max-w-[380px] flex-col items-center gap-3 text-center">
              <div className="sp-spinner" />
              <b className="text-[18px]">Reconnecting…</b>
              <span className="text-[14px] text-ink-muted">Your connection dropped. We&apos;ll put you back at the live moment, about {timecode(position + 15_000)}.</span>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => window.location.reload()}><WifiOff className="sp-icon" />Try now</Button>
                <Button size="sm" variant="ghost" onClick={() => setSetting("quality", "480p")}>Switch to data saver</Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* access revoked */}
      {revoked && (
        <motion.div className="absolute inset-0 grid place-items-center" style={{ background: "rgba(0,0,0,.86)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="flex max-w-[400px] flex-col items-center gap-3 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full" style={{ background: "#2a0f12", color: "var(--live)" }}>
              <Lock className="sp-icon" />
            </span>
            <b className="text-[18px]">{revoked.title}</b>
            <span className="text-[14px] text-ink-muted">{revoked.body}</span>
            <div className="flex flex-wrap justify-center gap-2">
              {revoked.primary ? <Button variant="primary" onClick={revoked.primary.onClick}>{revoked.primary.label}</Button> : <Button onClick={onLeave}>Browse other screenings</Button>}
              {revoked.secondary && <Button onClick={revoked.secondary.onClick}>{revoked.secondary.label}</Button>}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
