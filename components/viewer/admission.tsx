"use client";

import confetti from "canvas-confetti";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useNow } from "@/lib/clock";
import { films, sessionState, type Screening } from "@/lib/data";
import { naira, timecode } from "@/lib/format";
import { useRsvp } from "@/lib/api";
import { useAdmission, useStore } from "@/lib/store";
import { showState } from "@/components/viewer/state-dialog";
import { plans } from "@/lib/data";

export type Action = {
  label: string;
  short: string;
  variant: "primary" | "light" | "secondary";
  run: () => void;
  busy?: boolean;
  note?: string;
};

export function celebrate() {
  const colors = ["#f5b14c", "#ffc36b", "#f5f5f1", "#c2263a"];
  confetti({ particleCount: 70, spread: 70, startVelocity: 38, origin: { y: 0.7 }, colors, disableForReducedMotion: true });
}

/** One rule set for every "what can I do with this screening" button (PRD §3). */
export function useAdmissionAction(sc: Screening): Action {
  const router = useRouter();
  const now = useNow();
  const signedIn = useStore((s) => s.signedIn);
  const plan = useStore((s) => s.plan);
  const waitlisted = useStore((s) => s.waitlist.includes(sc.id));
  const addTicket = useStore((s) => s.addTicket);
  const adm = useAdmission(sc.id);
  const rsvp = useRsvp();
  const region = useStore((s) => s.region);
  const freeUsed = useStore((s) => s.freeUsed);
  const st = sessionState(sc, now);
  const film = films[sc.filmId];
  const go = (href: string) => router.push(href);
  const gate = (next: string) => (signedIn ? go(next) : go(`/sign-in?next=${encodeURIComponent(next)}&s=${sc.id}`));

  if (st === "ended") return { label: "This screening has ended", short: "Ended", variant: "secondary", run: () => showState("ended", sc.id) };
  if (sc.regions && !sc.regions.includes(region)) return { label: "Not available in your region", short: "Unavailable", variant: "secondary", note: "Rights limit this screening", run: () => showState("region", sc.id) };

  if (st === "live") {
    const [h, m] = timecode(now - sc.startsAt).split(":");
    const at = `${Number(h)}:${m}`;
    if (adm.admitted || sc.admission === "free") return { label: `Join at ${at}`, short: `Join at ${at}`, variant: "light", run: () => gate(sc.admission === "private" ? `/rooms/${sc.id}` : `/screenings/${sc.id}/watch`) };
    if (sc.admission === "ticket") return { label: `Buy ticket · join at ${at}`, short: "Buy ticket", variant: "primary", run: () => gate(`/screenings/${sc.id}/checkout`) };
  }

  if (adm.admitted && adm.ticket) {
    if (st === "lobby") return { label: "Enter lobby", short: "Enter lobby", variant: "primary", run: () => go(`/screenings/${sc.id}/lobby`) };
    return { label: "View ticket", short: "View ticket", variant: "secondary", run: () => go(`/screenings/${sc.id}/confirmed`), note: "✓ You have a seat" };
  }

  if (sc.taken >= sc.capacity) {
    return waitlisted
      ? { label: "On the waitlist", short: "On waitlist", variant: "secondary", run: () => showState("waitlist", sc.id), note: `${sc.waitlist ?? 0} on the waitlist` }
      : { label: "Join waitlist", short: "Join waitlist", variant: "secondary", note: `${sc.waitlist ?? 0} on the waitlist`, run: () => (signedIn ? showState("full", sc.id) : gate(`/screenings/${sc.id}`)) };
  }

  switch (sc.admission) {
    case "free":
      return {
        label: "RSVP · free",
        short: "RSVP",
        variant: "primary",
        busy: rsvp.isPending,
        note: `${sc.capacity - sc.taken} seats left`,
        run: () => {
          if (!signedIn) return gate(`/screenings/${sc.id}`);
          if (plan === "free" && freeUsed >= plans.free.freeScreeningsPerMonth) return showState("limit", sc.id);
          rsvp.mutate(sc.id, {
            onSuccess: () => {
              celebrate();
              toast.success("Seat reserved", { description: `${film.title} · we'll remind you before it starts.`, action: { label: "View", onClick: () => go(`/screenings/${sc.id}/confirmed`) } });
            },
          });
        },
      };
    case "plan":
      if (plan === "premiere")
        return { label: "Reserve with Premiere", short: "Reserve", variant: "primary", note: "Included with Premiere", run: () => { addTicket(sc.id, "plan"); celebrate(); go(`/screenings/${sc.id}/confirmed`); } };
      return { label: "Get Premiere to watch", short: "Upgrade", variant: "secondary", note: "Included with Premiere", run: () => go(`/plans?s=${sc.id}`) };
    case "private":
      return { label: "Invite only", short: "Invite only", variant: "secondary", run: () => showState("invite", sc.id) };
    default:
      if (plan === "premiere")
        return { label: "Reserve with Premiere", short: "Reserve", variant: "primary", note: "Included with Premiere", run: () => { addTicket(sc.id, "plan"); celebrate(); go(`/screenings/${sc.id}/confirmed`); } };
      return { label: `Reserve seat · ${naira(sc.price ?? 0)}`, short: "Reserve", variant: "primary", note: `${sc.capacity - sc.taken} of ${sc.capacity} seats left`, run: () => gate(`/screenings/${sc.id}/checkout`) };
  }
}
