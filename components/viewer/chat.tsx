"use client";

import { Flag, MoreHorizontal, Send, VolumeX } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Menu } from "@/components/ui/overlays";
import type { ChatMessage } from "@/lib/room";

export function ChatList({ messages, onReport, onMute, friendsOnly }: { messages: ChatMessage[]; onReport?: (id: string) => void; onMute?: (name: string) => void; friendsOnly?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(true);
  const list = friendsOnly ? messages.filter((m) => m.friend || m.mine || m.kind === "host") : messages;

  useEffect(() => {
    const el = ref.current;
    if (el && pinned) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [list.length, pinned]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          setPinned(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
        }}
        className="sp-chat no-scrollbar min-h-0 flex-1 overflow-y-auto px-[22px] py-5"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        <div className="mt-auto" />
        <AnimatePresence initial={false}>
          {list.map((m) =>
            m.kind === "system" ? (
              <motion.div key={m.id} className="sp-msg sp-msg--system" initial={{ opacity: 0 }} animate={{ opacity: 1 }} layout>
                {m.text}
              </motion.div>
            ) : (
              <motion.div key={m.id} layout className={`sp-msg group ${m.kind === "host" ? "sp-msg--host" : ""}`} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, height: 0 }} transition={{ type: "spring", stiffness: 500, damping: 36 }}>
                <span className={`sp-avatar ${m.tone}`}>{m.initials}</span>
                <div className="sp-msg__body" style={{ flex: 1 }}>
                  <span className="sp-msg__name">
                    {m.name}
                    <span>{m.at}</span>
                  </span>
                  <span className="sp-msg__text" style={m.mine ? { color: "var(--ink)" } : undefined}>{m.text}</span>
                </div>
                {!m.mine && m.kind === "user" && onReport && (
                  <Menu
                    trigger={
                      <button type="button" className="sp-btn sp-btn--ghost sp-btn--icon opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100" aria-label={`Options for ${m.name}'s message`} style={{ width: 32, height: 32, color: "var(--ink-faint)" }}>
                        <MoreHorizontal className="sp-icon" />
                      </button>
                    }
                    items={[
                      { label: "Report message", icon: <Flag className="sp-icon" />, danger: true, onSelect: () => { onReport(m.id); toast("Thanks. A moderator will review it.", { description: "The message is hidden for you." }); } },
                      ...(onMute ? [{ label: `Mute ${m.name}`, icon: <VolumeX className="sp-icon" />, onSelect: () => { onMute(m.name); toast(`${m.name} is muted for you`); } }] : []),
                    ]}
                  />
                )}
              </motion.div>
            ),
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {!pinned && (
          <motion.button type="button" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} onClick={() => { setPinned(true); ref.current?.scrollTo({ top: ref.current.scrollHeight }); }} className="sp-btn sp-btn--sm sp-btn--light absolute bottom-3 left-1/2 -translate-x-1/2">
            New messages ↓
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Reactions({ counts, onReact, order }: { counts: Record<string, number>; onReact: (e: string) => void; order: string[] }) {
  return (
    <div className="sp-reactions flex-wrap" role="group" aria-label="Reactions">
      {order.map((e) => (
        <motion.button key={e} type="button" className="sp-react" whileTap={{ scale: 1.25 }} whileHover={{ y: -2 }} onClick={() => onReact(e)} aria-label={`React ${e}${counts[e] ? `, ${counts[e]}` : ""}`}>
          <span>{e}</span>
          {counts[e] ? (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={counts[e]} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} className="sp-mono" style={{ fontSize: 12 }}>
                {counts[e]}
              </motion.span>
            </AnimatePresence>
          ) : null}
        </motion.button>
      ))}
    </div>
  );
}

export function Composer({ onSend, placeholder, disabled }: { onSend: (t: string) => void; placeholder: string; disabled?: boolean }) {
  const [v, setV] = useState("");
  return (
    <form
      className="sp-composer"
      style={{ paddingLeft: 6 }}
      onSubmit={(e) => {
        e.preventDefault();
        onSend(v);
        setV("");
      }}
    >
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} aria-label={placeholder} disabled={disabled} maxLength={280} className="h-full min-w-0 flex-1 bg-transparent px-2.5 outline-none" style={{ color: "var(--ink)", font: "500 14px var(--font-sans)" }} />
      <motion.button type="submit" whileTap={{ scale: 0.9 }} className="sp-btn sp-btn--primary sp-btn--icon" style={{ width: 36, height: 36 }} aria-label="Send" disabled={!v.trim() || disabled}>
        <Send className="sp-icon" style={{ width: 16, height: 16 }} />
      </motion.button>
    </form>
  );
}

/** Emoji drifting up over the picture */
export function FloatingLayer({ items }: { items: { id: string; emoji: string; x: number }[] }) {
  return (
    <div aria-hidden className="pointer-events-none absolute bottom-[160px] right-10 top-1/3 w-[120px] overflow-hidden">
      <AnimatePresence>
        {items.map((r) => (
          <motion.span
            key={r.id}
            style={{ position: "absolute", bottom: 0, right: `${r.x}%`, fontSize: 28 }}
            initial={{ y: 0, opacity: 0, scale: 0.4 }}
            animate={{ y: -260, opacity: [0, 1, 1, 0], scale: [0.4, 1.15, 1, 0.9], x: [0, -12, 8, -6] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 3, ease: "easeOut" }}
          >
            {r.emoji}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
