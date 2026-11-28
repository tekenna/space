"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { filmList, films, screenings, wat, type Film, type Screening } from "./data";
import { useStore, type PayMethod } from "./store";

/**
 * Mock fetchers with network-like latency. Each maps 1:1 to a NestJS endpoint
 * in the PRD's API surface so swapping to `fetch(API_URL + ...)` is local.
 */
const API = process.env.NEXT_PUBLIC_API_URL;
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms + Math.random() * 200));

async function get<T>(path: string, mock: () => T, ms?: number): Promise<T> {
  if (API) {
    const res = await fetch(API + path, { credentials: "include" });
    if (!res.ok) throw new Error(`${res.status} ${path}`);
    return res.json();
  }
  await wait(ms);
  return mock();
}

// ── Events (business broadcasts) ───────────────────────────────────────────
export type EventTier = { id: string; name: string; price: number; fee: number; left: number; perks: string[] };
export type LiveEvent = {
  slug: string;
  title: string;
  org: string;
  orgInitials: string;
  startsAt: number;
  durationMin: number;
  image: string;
  status: "on-air" | "scheduled" | "rescheduled" | "cancelled";
  rescheduledFrom?: number;
  summary: string;
  tiers: EventTier[];
  support: string;
  refund: string;
  delaySec: number;
};

export const events: LiveEvent[] = [
  {
    slug: "nosferatu-live-score",
    title: "Nosferatu with a live score",
    org: "Lagos Film Society",
    orgInitials: "LF",
    startsAt: wat(11, 28, 20, 0),
    durationMin: 120,
    image: "/stills/nosferatu.jpg",
    status: "on-air",
    summary: "Murnau's 1922 classic with a new score performed live from Freedom Park by a six-piece ensemble, followed by a 20-minute Q&A with the composer.",
    tiers: [
      { id: "general", name: "General", price: 500000, fee: 25000, left: 86, perks: ["Live broadcast in HD", "Text chat and reactions"] },
      { id: "vip", name: "VIP", price: 1200000, fee: 60000, left: 9, perks: ["Everything in General", "Ask questions in the Q&A", "Backstage stream after the show"] },
    ],
    support: "help@lagosfilmsociety.example",
    refund: "Full refund up to 24 hours before start. If the event is cancelled or rescheduled, you can get a full refund.",
    delaySec: 15,
  },
  {
    slug: "midnight-horror-marathon",
    title: "Midnight horror marathon",
    org: "Abuja Cinema Club",
    orgInitials: "AC",
    startsAt: wat(12, 5, 23, 0),
    rescheduledFrom: wat(11, 28, 23, 0),
    durationMin: 300,
    image: "/stills/notld.jpg",
    status: "rescheduled",
    summary: "Three films, one ticket: Night of the Living Dead, Carnival of Souls and The Little Shop of Horrors, hosted live between features.",
    tiers: [{ id: "general", name: "Marathon pass", price: 400000, fee: 20000, left: 140, perks: ["Three features", "Live host between films", "Text chat"] }],
    support: "hello@abujacinemaclub.example",
    refund: "Refunds up to 48 hours before start.",
    delaySec: 15,
  },
];

events.push({
  slug: "noir-night-detour",
  title: "Noir night: Detour",
  org: "Lagos Film Society",
  orgInitials: "LF",
  startsAt: wat(11, 13, 22, 0),
  durationMin: 90,
  image: "/posters/detour.jpg",
  status: "cancelled",
  summary: "Edgar G. Ulmer's 1945 noir with a live introduction from a film critic.",
  tiers: [{ id: "general", name: "General", price: 200000, fee: 10000, left: 0, perks: ["Live broadcast", "Text chat"] }],
  support: "hello@lagosfilm.example",
  refund: "Cancelled events are refunded in full.",
  delaySec: 15,
});

export const eventBySlug = (slug: string) => events.find((e) => e.slug === slug);

// ── Notifications ──────────────────────────────────────────────────────────
export type Notification = {
  id: string;
  kind: "reminder" | "rsvp" | "waitlist" | "reschedule" | "billing";
  title: string;
  body: string;
  cta: string;
  href: string;
  ago: string;
};

const notifications: Notification[] = [
  { id: "n1", kind: "reminder", title: "Charade starts in 30 minutes", body: "The lobby opens at 9:15 PM.", cta: "Go to lobby", href: "/screenings/charade-tonight/lobby", ago: "2m" },
  { id: "n0", kind: "rsvp", title: "Tolu invited you to a watch party", body: "Charade · tonight · Tolu's Friday film club is live now", cta: "Open invite", href: "/invite/friday-film-club", ago: "5m" },
  { id: "n2", kind: "rsvp", title: "Tolu accepted your invite", body: "Night of the Living Dead · Fri 4 Dec · 5 of 6 going", cta: "View guests", href: "/host/notld-private", ago: "1h" },
  { id: "n3", kind: "waitlist", title: "A seat opened for The Phantom of the Opera", body: "You're first on the waitlist. Claim it within 10 minutes.", cta: "Claim seat", href: "/screenings/phantom-tonight/checkout?claim=1", ago: "1h" },
  { id: "n6", kind: "reschedule", title: "Noir night: Detour was cancelled", body: "Lagos Film Society cancelled the event. Your ₦2,100 ticket is being refunded.", cta: "Refund status", href: "/events/noir-night-detour", ago: "2d" },
  { id: "n4", kind: "reschedule", title: "Event rescheduled: Midnight horror marathon", body: "Moved to Sat 5 Dec, 11:00 PM. Your ticket still works, or get a refund.", cta: "Review options", href: "/events/midnight-horror-marathon", ago: "3h" },
  { id: "n5", kind: "billing", title: "Your card expires before renewal", body: "Update it before 28 Dec to keep Premiere.", cta: "Update card", href: "/account/orders", ago: "Yesterday" },
];

export function useNotifications() {
  return useQuery({ queryKey: ["notifications"], queryFn: () => get("/me/notifications", () => notifications, 150) });
}

// ── Search ─────────────────────────────────────────────────────────────────
export type SearchKind = "all" | "films" | "events" | "hosts";
export type SearchResult = { films: { film: Film; next?: Screening }[]; events: LiveEvent[]; hosts: { name: string; initials: string; sub: string }[] };

const hosts = [
  { name: "Lagos Film Society", initials: "LF", sub: "Organizer · 14 events" },
  { name: "Abuja Cinema Club", initials: "AC", sub: "Organizer · 3 events" },
];

export function searchCatalogue(q: string): SearchResult {
  const n = q.trim().toLowerCase();
  const match = (s: string) => s.toLowerCase().includes(n);
  const fl = filmList
    .filter((f) => !n || match(f.title) || f.genres.some(match) || match(f.director) || String(f.year).includes(n))
    .map((film) => ({ film, next: screenings.filter((s) => s.filmId === film.id && s.admission !== "private").sort((a, b) => a.startsAt - b.startsAt)[0] }))
    .filter((r) => r.next);
  const ev = events.filter((e) => e.status !== "cancelled").filter((e) => !n || match(e.title) || match(e.org) || match(e.summary) || n === "events" || n === "live events");
  const hs = hosts.filter((h) => n && match(h.name));
  return { films: fl, events: ev, hosts: hs };
}

export function useSearch(q: string) {
  return useQuery({ queryKey: ["search", q], queryFn: () => get(`/catalogue/search?q=${encodeURIComponent(q)}`, () => searchCatalogue(q), 220), placeholderData: (prev) => prev });
}

// ── Checkout (Paystack hosted checkout in production) ──────────────────────
export type CheckoutInput = { screeningId: string; method: PayMethod; email: string; card?: string; price?: { amount: number; fee: number } };
export class PaymentError extends Error {
  constructor(public code: "declined" | "pending" | "expired" | "sold-out" | "late", message: string) {
    super(message);
  }
}

/**
 * Simulates: create order → hold seat → Paystack charge → webhook verification.
 * Card …0002 declines, …0077 stays pending, …0051 settles after the seat hold was released.
 */
export function useCheckout() {
  const addTicket = useStore((s) => s.addTicket);
  return useMutation({
    mutationFn: async (input: CheckoutInput) => {
      await wait(900);
      const digits = (input.card ?? "").replace(/\D/g, "");
      if (digits.endsWith("0002")) throw new PaymentError("declined", "Your bank declined the payment. You weren't charged.");
      if (digits.endsWith("0077")) throw new PaymentError("pending", "Your bank is still confirming the payment.");
      if (digits.endsWith("0051")) { await wait(900); throw new PaymentError("late", "Your payment arrived after the seat was released."); }
      await wait(700); // webhook verification
      return addTicket(input.screeningId, input.method, input.price);
    },
  });
}

export function useRsvp() {
  const addTicket = useStore((s) => s.addTicket);
  return useMutation({
    mutationFn: async (screeningId: string) => {
      await wait(500);
      return addTicket(screeningId, "rsvp");
    },
  });
}

export function useSubscribe() {
  const subscribe = useStore((s) => s.subscribe);
  return useMutation({
    mutationFn: async () => {
      await wait(1200);
      subscribe();
      return true;
    },
  });
}

export { films };

/** Display title for any ticket: a screening's film, or a business event + tier */
export function ticketTitle(screeningId: string) {
  if (screeningId.startsWith("event:")) {
    const [, slug, tier] = screeningId.split(":");
    const ev = eventBySlug(slug);
    return { title: ev?.title ?? "Live event", kind: ev?.tiers.find((t) => t.id === tier)?.name ?? "ticket" };
  }
  const sc = screenings.find((s) => s.id === screeningId);
  return { title: sc ? films[sc.filmId].title : "Screening", kind: "ticket" };
}
