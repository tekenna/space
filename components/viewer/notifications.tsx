"use client";

import { CalendarClock, CreditCard, Settings, Ticket, UserCheck, Bell } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useNotifications, type Notification } from "@/lib/api";
import { useStore } from "@/lib/store";

const kindUi: Record<Notification["kind"], [typeof Bell, string]> = {
  reminder: [Bell, "var(--marquee)"],
  rsvp: [UserCheck, "var(--info)"],
  waitlist: [Ticket, "var(--success)"],
  reschedule: [CalendarClock, "var(--live)"],
  billing: [CreditCard, "#ffd591"],
};

export function NotificationList({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { data, isLoading } = useNotifications();
  const read = useStore((s) => s.readNotifications);
  const markRead = useStore((s) => s.markRead);
  const items = compact ? (data ?? []).slice(0, 5) : data ?? [];
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-line px-[18px] py-4">
        <b className="text-[17px]">Notifications</b>
        <div className="flex gap-1">
          <button type="button" className="sp-btn sp-btn--ghost sp-btn--sm" onClick={() => markRead((data ?? []).map((n) => n.id))}>Mark all read</button>
          <Link href="/account/settings" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label="Notification settings" style={{ width: 36, height: 36 }} onClick={onNavigate}>
            <Settings className="sp-icon" />
          </Link>
        </div>
      </div>
      {isLoading &&
        Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-3.5 border-b border-line px-[18px] py-4">
            <div className="sp-skel h-9 w-9 rounded-full" />
            <div className="flex flex-1 flex-col gap-2"><div className="sp-skel h-3.5 w-3/4" /><div className="sp-skel h-3 w-1/2" /></div>
          </div>
        ))}
      {items.map((n, k) => {
        const [Icon, color] = kindUi[n.kind];
        const unread = !read.includes(n.id);
        return (
          <motion.div key={n.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: k * 0.04 }}>
            <Link href={n.href} onClick={() => { markRead([n.id]); onNavigate?.(); }} className="flex gap-3.5 border-b border-line px-[18px] py-4 no-underline transition-colors hover:bg-[#1f1f1f]" style={{ color: "var(--ink)", background: unread ? "#1a1a1a" : undefined }}>
              <span className="grid h-9 w-9 flex-none place-items-center rounded-full" style={{ background: "#2a2a2a", color }}>
                <Icon className="sp-icon" />
              </span>
              <div className="flex flex-1 flex-col gap-1">
                <b className="text-[14px] leading-[19px]">{n.title}</b>
                <span className="text-[13px] leading-[18px] text-ink-muted">{n.body}</span>
                <span style={{ font: "700 13px var(--font-sans)", color: "var(--marquee)" }}>{n.cta} ›</span>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="text-[11px] text-ink-faint">{n.ago}</span>
                {unread && <motion.span layoutId={`dot-${n.id}`} className="h-2 w-2 rounded-full" style={{ background: "var(--velvet)" }} />}
              </div>
            </Link>
          </motion.div>
        );
      })}
      {compact && (
        <Link href="/notifications" onClick={onNavigate} className="block p-3.5 text-center no-underline" style={{ font: "600 13px var(--font-sans)", color: "var(--ink-muted)" }}>
          See all notifications
        </Link>
      )}
    </div>
  );
}
