"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { films, type Screening } from "./data";
import { fmtTime, timecode } from "./format";
import { nowSnapshot, useNow } from "./clock";

/**
 * Simulated realtime room. In production this is a Socket.IO channel per
 * session (PRD §7: session state, chat, reactions, moderation events).
 * The shape of `RoomEvent` mirrors those socket payloads.
 */
export type ChatMessage = {
  id: string;
  kind: "user" | "system" | "host";
  name: string;
  initials: string;
  tone: string;
  text: string;
  at: string; // wall clock in lobby, film time during playback
  friend?: boolean;
  mine?: boolean;
};

export type FloatingReaction = { id: string; emoji: string; x: number };

const crowd = [
  { name: "Zainab", initials: "ZB", tone: "a3", friend: true },
  { name: "Tolu", initials: "TK", tone: "a2", friend: true },
  { name: "Ifeoma", initials: "IE", tone: "a4", friend: true },
  { name: "Femi N.", initials: "FN", tone: "a5" },
  { name: "Kunle", initials: "KA", tone: "a1" },
  { name: "Bisi", initials: "BO", tone: "a4" },
  { name: "Chidi", initials: "CN", tone: "a3" },
];

const lobbyLines = ["saved you both a seat 🍿", "Seen it ten times. The ending still gets me.", "first time doing one of these, how does it work?", "the popcorn is ready", "sound check, can everyone hear the music?", "Lagos represent", "is it captions on for everyone?", "here early for once"];
const filmLines = ["the way the camera just holds on her face", "wait, who is he really??", "that rooftop scene 😮", "the score is doing all the work and I love it", "I did NOT see that coming", "the costumes in this", "okay this is my favourite part", "everyone shh", "they don't make them like this anymore", "goosebumps"];

export const reactionSet = ["😭", "❤️", "😮", "👏", "🍿", "🔥", "😂"];

let seq = 0;
const uid = () => `m${++seq}-${Math.random().toString(36).slice(2, 6)}`;

export function useRoom(sc: Screening, phase: "lobby" | "live" | "private") {
  const film = films[sc.filmId];
  const [messages, setMessages] = useState<ChatMessage[]>(() => seed(sc, phase));
  const [floating, setFloating] = useState<FloatingReaction[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>(phase === "lobby" ? { "👋": 12, "🍿": 9, "❤️": 4, "🔥": 3 } : { "😭": 31, "❤️": 18, "😮": 6, "👏": 4 });
  const [present, setPresent] = useState(phase === "private" ? 6 : Math.max(8, sc.taken));
  const [muted, setMuted] = useState<string[]>([]);
  const [strikes, setStrikes] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const now = useNow();
  const stamp = useCallback(() => (phase === "lobby" ? fmtTime(nowSnapshot()) : timecode(nowSnapshot() - sc.startsAt)), [phase, sc.startsAt]);

  const float = useCallback((emoji: string) => {
    const r: FloatingReaction = { id: uid(), emoji, x: Math.random() * 60 };
    setFloating((f) => [...f.slice(-24), r]);
    timers.current.push(setTimeout(() => setFloating((f) => f.filter((x) => x.id !== r.id)), 3200));
  }, []);

  // Incoming traffic
  useEffect(() => {
    const lines = phase === "lobby" ? lobbyLines : filmLines;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      const p = crowd[Math.floor(Math.random() * crowd.length)];
      const r = Math.random();
      if (r < 0.45) {
        setMessages((m) => [...m.slice(-60), { id: uid(), kind: "user", ...p, text: lines[Math.floor(Math.random() * lines.length)], at: stamp() }]);
      } else if (r < 0.8) {
        const e = phase === "lobby" ? ["👋", "🍿", "❤️", "🔥"][Math.floor(Math.random() * 4)] : reactionSet[Math.floor(Math.random() * 4)];
        setCounts((c) => ({ ...c, [e]: (c[e] ?? 0) + 1 }));
        float(e);
      } else if (phase !== "private") {
        setPresent((n) => n + 1);
        setMessages((m) => [...m.slice(-60), { id: uid(), kind: "system", name: "", initials: "", tone: "", text: phase === "lobby" ? `${["Kemi", "Dayo", "Uche", "Amara"][Math.floor(Math.random() * 4)]} joined` : `${["Kemi", "Dayo", "Uche"][Math.floor(Math.random() * 3)]} joined late at ${stamp()}`, at: stamp() }]);
      }
      timers.current.push(setTimeout(loop, 2200 + Math.random() * 3800));
    };
    timers.current.push(setTimeout(loop, 1500));
    const t = timers.current;
    return () => {
      alive = false;
      t.forEach(clearTimeout);
    };
  }, [phase, float, stamp]);

  // Room rule: no links in public rooms. A second attempt gets the viewer removed (moderation, FR-04/FR-09).
  const send = useCallback(
    (text: string) => {
      if (!text.trim() || strikes >= 2) return;
      if (phase !== "private" && /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|ly|ng|io|net|org)\b)/i.test(text)) {
        setStrikes((n) => n + 1);
        setMessages((m) => [...m, { id: uid(), kind: "system", name: "", initials: "", tone: "", text: strikes === 0 ? "Links aren't allowed in this room. Sending another removes you." : "A moderator removed you for posting links.", at: stamp() }]);
        return;
      }
      setMessages((m) => [...m, { id: uid(), kind: "user", name: "You", initials: "AO", tone: "a1", text: text.trim(), at: stamp(), mine: true }]);
    },
    [stamp, strikes, phase],
  );

  const react = useCallback(
    (emoji: string) => {
      setCounts((c) => ({ ...c, [emoji]: (c[emoji] ?? 0) + 1 }));
      float(emoji);
    },
    [float],
  );

  const report = useCallback((id: string) => setMessages((m) => m.filter((x) => x.id !== id)), []);
  const mute = useCallback((name: string) => setMuted((x) => [...x, name]), []);

  return { film, messages: messages.filter((m) => !muted.includes(m.name)), floating, counts, present, send, react, report, mute, now, removed: strikes >= 2 };
}

function seed(sc: Screening, phase: "lobby" | "live" | "private"): ChatMessage[] {
  const t = (min: number) => (phase === "lobby" ? fmtTime(sc.startsAt - min * 60_000) : timecode(Math.max(0, nowSnapshot() - sc.startsAt - min * 1000)));
  if (phase === "lobby")
    return [
      { id: uid(), kind: "system", name: "", initials: "", tone: "", text: "Ifeoma joined", at: t(16) },
      { id: uid(), kind: "user", ...crowd[0], text: "saved you both a seat 🍿", at: t(16) },
      { id: uid(), kind: "user", ...crowd[3], text: "Seen it ten times. The ending still gets me.", at: t(15) },
      { id: uid(), kind: "user", ...crowd[2], text: "first time doing one of these, how does it work?", at: t(15) },
      { id: uid(), kind: "host", name: "Space Cinema", initials: "SP", tone: "a1", text: `Welcome in. At ${fmtTime(sc.startsAt)} everyone starts together. Chat stays open during the film; reactions float over the screen.`, at: t(15) },
    ];
  return [
    { id: uid(), kind: "user", ...crowd[3], text: "the way the camera just holds on her face", at: t(74) },
    { id: uid(), kind: "user", ...crowd[0], text: "wait, who is he really??", at: t(41) },
    { id: uid(), kind: "system", name: "", initials: "", tone: "", text: `Kemi joined late at ${t(28)}`, at: t(28) },
    { id: uid(), kind: "user", ...crowd[2], text: "that rooftop scene 😮", at: t(10) },
    { id: uid(), kind: "user", ...crowd[1], text: "the score is doing all the work and I love it", at: t(2) },
  ];
}

/**
 * Canonical playhead (PRD §7 "Scheduled movie playback"): position is derived
 * from the server schedule, never from local play state. The player seeks to
 * it on join, on reconnect, and whenever drift exceeds 2 s.
 */
export function usePlayhead(sc: Screening) {
  const now = useNow();
  const film = films[sc.filmId];
  const duration = film.runtime * 60_000;
  const position = Math.min(duration, Math.max(0, now - sc.startsAt));
  return { position, duration, pct: (position / duration) * 100, ended: position >= duration };
}

/** Browser online/offline, used for the reconnect state */
export function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}
