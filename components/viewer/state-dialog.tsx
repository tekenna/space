"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { create } from "zustand";
import { AdmissionState, stateIcons, type AdmissionStateProps } from "@/components/viewer/states";
import { useNow } from "@/lib/clock";
import { films, plans, screeningById, screeningsFor, sessionState, type Screening } from "@/lib/data";
import { fmtDay, fmtTime, naira } from "@/lib/format";
import { useStore } from "@/lib/store";

/**
 * Every "admission failed or changed" moment from the edge-case board (PRD §3)
 * goes through here, so each one says what happened and what to do next.
 */
export type StateKind = "full" | "waitlist" | "claim" | "region" | "invite" | "limit" | "late" | "cancelled" | "rescheduled" | "ended" | "removed" | "plan-ending" | "device";

type Open = { kind: StateKind; screeningId?: string; extra?: Record<string, string> } | null;
export const useStateDialog = create<{ open: Open; show: (o: NonNullable<Open>) => void; close: () => void }>()((set) => ({
  open: null,
  show: (open) => set({ open }),
  close: () => set({ open: null }),
}));
export const showState = (kind: StateKind, screeningId?: string, extra?: Record<string, string>) => useStateDialog.getState().show({ kind, screeningId, extra });

export const regionNames: Record<string, string> = { NG: "Nigeria", GH: "Ghana", KE: "Kenya" };

/** Builds the card for a state; shared by the dialog host and the help gallery */
export function useStateCard(kind: StateKind, sc?: Screening, extra?: Record<string, string>): AdmissionStateProps {
  const router = useRouter();
  const now = useNow();
  const close = useStateDialog((s) => s.close);
  const waitlist = useStore((s) => s.waitlist);
  const leave = useStore((s) => s.leaveWaitlist);
  const setSetting = useStore((s) => s.setSetting);
  const region = useStore((s) => s.region);
  const film = sc ? films[sc.filmId] : films.phantom;
  const go = (href: string) => { close(); router.push(href); };
  const next = sc ? screeningsFor(film.id).filter((s) => s.id !== sc.id && sessionState(s, now) === "scheduled").sort((a, b) => a.startsAt - b.startsAt)[0] : undefined;
  const pos = sc ? Math.max(1, (sc.waitlist ?? 2) - 9 + waitlist.indexOf(sc.id)) : 3;

  switch (kind) {
    case "full":
      return { overline: "Capacity", tone: "bad", icon: stateIcons.full, title: "This screening is full", body: `All ${sc?.capacity ?? 120} seats for ${film.title} are taken. Join the waitlist and we'll email you the moment one opens.`, poster: film.poster, primary: { label: "Join waitlist", onClick: () => { useStore.getState().joinWaitlist(sc!.id); showState("waitlist", sc!.id); } }, secondary: { label: "See other times", onClick: () => go(sc ? `/screenings/${sc.id}` : "/schedule") } };
    case "waitlist":
      return { overline: "Waitlist", tone: "warn", icon: stateIcons.waitlist, title: `You're #${pos} on the waitlist`, body: "We'll notify you if a seat opens. You'll have 10 minutes to claim it before it goes to the next person.", poster: film.poster, primary: { label: "Leave waitlist", onClick: () => { leave(sc!.id); close(); toast("You left the waitlist"); } }, secondary: { label: "Turn on push alerts", onClick: async () => { if ("Notification" in window) await Notification.requestPermission(); setSetting("pushReminders", true); close(); toast.success("We'll alert you the moment a seat opens"); } } };
    case "claim":
      return { overline: "Waitlist", tone: "ok", icon: stateIcons.claim, title: "A seat opened for you", body: <>Claim it within <b className="text-ink">{extra?.left ?? "09:41"}</b>. After that it goes to the next person on the list.</>, poster: film.poster, primary: { label: `Claim seat · ${naira(sc?.price ?? 200000)}`, onClick: () => go(`/screenings/${sc?.id ?? "phantom-tonight"}/checkout?claim=1`) }, secondary: { label: "Pass", onClick: () => { close(); toast("We offered the seat to the next person"); } } };
    case "region":
      return { overline: "Region", tone: "bad", icon: stateIcons.region, title: "Not available in your region", body: `The rights holder limits this screening to ${(sc?.regions ?? ["NG"]).map((r) => regionNames[r]).join(", ")}. It looks like you're in ${regionNames[extra?.region ?? region] ?? "another country"}. If that's wrong, turn off any VPN and try again.`, primary: { label: "Browse screenings near you", onClick: () => go("/schedule") }, secondary: { label: "Help", onClick: () => go("/help") } };
    case "invite":
      return { overline: "Invitation", tone: "bad", icon: stateIcons.invite, title: "This is a private screening", body: "You need an invitation from the host to join. If you were invited, sign in with the email the invite was sent to.", primary: { label: "Switch account", onClick: () => go("/sign-in") }, secondary: { label: "Ask host to resend", onClick: () => { close(); toast("We asked the host to resend your invite"); } } };
    case "limit":
      return { overline: "Plan limit", tone: "warn", icon: stateIcons.limit, title: "You've used this month's free screenings", body: `You've used all ${plans.free.freeScreeningsPerMonth} of Matinee's free screenings for November. They reset on 1 Dec, or upgrade to keep going tonight.`, primary: { label: "Upgrade to Premiere", onClick: () => go(`/plans/checkout${sc ? `?s=${sc.id}` : ""}`) }, secondary: { label: "Buy one ticket · ₦1,000", onClick: () => go(`/screenings/${sc?.id ?? "detour-tonight"}/checkout?single=1`) } };
    case "late":
      return { overline: "Payment", tone: "bad", icon: stateIcons.late, title: "Your payment arrived after the seat was released", body: `We received ${extra?.amount ?? naira((sc?.price ?? 0) + (sc?.fee ?? 0))} but the screening filled up while your bank processed it. We've started a full refund; expect it in 3–5 working days.`, primary: { label: "Choose another time", onClick: () => go(next ? `/screenings/${next.id}` : "/schedule") }, secondary: { label: "Refund details", onClick: () => go("/account/orders") } };
    case "cancelled":
      return { overline: "Cancelled", tone: "bad", icon: stateIcons.cancelled, title: `${extra?.title ?? "This event"} was cancelled`, body: `The organizer cancelled this event. Your ${extra?.amount ?? ""} ticket is being refunded to the card ending 4081.`, poster: extra?.poster, primary: { label: "See similar events", onClick: () => go("/search?q=events") }, secondary: { label: "Refund status", onClick: () => go("/account/orders") } };
    case "rescheduled":
      return { overline: "Rescheduled", tone: "warn", icon: stateIcons.rescheduled, title: `This event moved to ${extra?.when ?? "a new date"}`, body: `Your ticket works for the new date. If you can't make it, you can ask for a refund until ${extra?.until ?? "the day before"}.`, poster: extra?.poster, primary: { label: "Keep my ticket", onClick: () => { close(); toast.success("Your ticket is kept for the new date"); } }, secondary: { label: "Request refund", onClick: () => { close(); if (extra?.code) useStore.getState().requestRefund(extra.code); toast("Refund requested", { description: "Most refunds land in 3–5 working days." }); } } };
    case "ended":
      return { overline: "Ended", tone: "idle", icon: stateIcons.ended, title: "This screening has ended", body: `${film.title} finished at ${sc ? fmtTime(sc.startsAt + film.runtime * 60_000) : "11:23 PM"}, so new viewers can't join.${next ? ` It's on again ${fmtDay(next.startsAt)} at ${fmtTime(next.startsAt)}.` : ""}`, poster: film.poster, primary: { label: next ? `Reserve ${fmtDay(next.startsAt).split(" ")[0]}` : "See schedule", onClick: () => go(next ? `/screenings/${next.id}` : "/schedule") }, secondary: { label: "Browse tonight", onClick: () => go("/schedule") } };
    case "removed":
      return { overline: "Moderation", tone: "bad", icon: stateIcons.removed, title: "You were removed from this room", body: "A moderator removed you for repeated messages that broke the room rules. You can still join other screenings.", primary: { label: "Read the rules", onClick: () => go("/help") }, secondary: { label: "Appeal", onClick: () => { close(); toast("Appeal sent. We reply within a day."); } } };
    case "plan-ending":
      return { overline: "Membership", tone: "warn", icon: stateIcons.limit, title: "Your Premiere period ends mid-film", body: "Your plan ends at midnight, but you can finish this screening. Renew to keep Premiere screenings after tonight.", primary: { label: "Renew Premiere", onClick: () => { useStore.getState().resumeRenewal(); close(); toast.success("Premiere will renew"); } }, secondary: { label: "Not now", onClick: close } };
    case "device":
      return { overline: "Device", tone: "bad", icon: stateIcons.device, title: "Your browser can't play this film", body: "This title needs protected playback that your browser doesn't support. Try the latest Chrome, Edge, Safari or Firefox.", primary: { label: "Run playback test", onClick: () => { close(); toast(supportsPlayback() ? "Playback test passed on this browser" : "This browser can't play protected video"); } }, secondary: { label: "Help", onClick: () => go("/help") } };
  }
}

/** Media Source Extensions or native HLS are needed for adaptive playback */
export function supportsPlayback() {
  if (typeof window === "undefined") return true;
  const v = document.createElement("video");
  return "MediaSource" in window || "ManagedMediaSource" in window || v.canPlayType("application/vnd.apple.mpegurl") !== "";
}

export function StateDialogHost() {
  const open = useStateDialog((s) => s.open);
  const close = useStateDialog((s) => s.close);
  const card = useStateCard(open?.kind ?? "full", open?.screeningId ? screeningById(open.screeningId) : undefined, open?.extra);
  return <AdmissionState open={!!open} onOpenChange={(v) => !v && close()} {...card} />;
}
