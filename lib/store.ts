"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { FilmId, Screening } from "./data";
import { screeningById, wat } from "./data";

export type PlanId = "free" | "premiere";
export type PayMethod = "card" | "transfer" | "ussd" | "plan" | "rsvp" | "invite";

export type Ticket = {
  code: string;
  screeningId: string;
  method: PayMethod;
  amount: number; // kobo, admission
  fee: number; // kobo
  createdAt: number;
  status: "confirmed" | "refunded" | "refund-requested";
};

export type HostedScreening = {
  id: string;
  filmId: FilmId;
  startsAt: number;
  guests: { email: string; name: string; status: "going" | "pending" | "declined" | "revoked" }[];
  voice: boolean;
  camera: boolean;
  note: string;
};

export type Settings = {
  captions: boolean;
  captionSize: "S" | "M" | "L";
  audioDescription: boolean;
  reduceMotion: boolean;
  autoplayTrailers: boolean;
  quality: "auto" | "1080p" | "720p" | "480p";
  dataSaver: boolean;
  emailReminders: boolean;
  pushReminders: boolean;
  reminderLead: 15 | 30 | 60;
  friendsActivity: boolean;
  marketing: boolean;
};

type State = {
  signedIn: boolean;
  verified: boolean;
  email: string;
  plan: PlanId;
  planRenewsAt: number | null;
  planCancelled: boolean;
  tickets: Ticket[];
  waitlist: string[];
  myList: FilmId[];
  reminders: string[];
  hosted: HostedScreening[];
  taste: { genres: string[]; times: string[]; onboarded: boolean };
  settings: Settings;
  readNotifications: string[];
  region: string;
  freeUsed: number;

  signIn: (email: string) => void;
  signOut: () => void;
  verify: () => void;
  addTicket: (screeningId: string, method: PayMethod, price?: { amount: number; fee: number }) => Ticket;
  requestRefund: (code: string) => void;
  joinWaitlist: (screeningId: string) => void;
  leaveWaitlist: (screeningId: string) => void;
  setRegion: (r: string) => void;
  toggleList: (id: FilmId) => void;
  toggleReminder: (screeningId: string) => void;
  subscribe: () => void;
  cancelRenewal: () => void;
  resumeRenewal: () => void;
  host: (h: HostedScreening) => void;
  updateHosted: (id: string, fn: (h: HostedScreening) => HostedScreening) => void;
  cancelHosted: (id: string) => void;
  setTaste: (t: Partial<State["taste"]>) => void;
  setSetting: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
  markRead: (ids: string[]) => void;
};

const code = () =>
  "SPC-" + Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      signedIn: true,
      verified: true,
      email: "ada.okafor@example.com",
      plan: "free",
      planRenewsAt: null,
      planCancelled: false,
      tickets: [
        { code: "SPC-9H3D", screeningId: "shop-tonight", method: "card", amount: 180000, fee: 15000, createdAt: wat(11, 26, 14, 2), status: "confirmed" },
        { code: "SPC-4MWT", screeningId: "general-mon", method: "rsvp", amount: 0, fee: 0, createdAt: wat(11, 25, 10, 40), status: "confirmed" },
        { code: "SPC-MH5D", screeningId: "event:midnight-horror-marathon:general", method: "card", amount: 400000, fee: 20000, createdAt: wat(11, 20, 12, 30), status: "confirmed" },
        { code: "SPC-T0LU", screeningId: "charade-party", method: "invite", amount: 0, fee: 0, createdAt: wat(11, 27, 18, 5), status: "confirmed" },
      ],
      waitlist: [],
      myList: ["nosferatu", "caligari", "sherlock", "metropolis"],
      reminders: ["nosferatu-sun", "caligari-wed"],
      hosted: [
        {
          id: "notld-private",
          filmId: "notld",
          startsAt: wat(12, 4, 21, 0),
          voice: true,
          camera: true,
          note: "Bring snacks. We start on time.",
          guests: [
            { email: "tolu@example.com", name: "Tolu Kareem", status: "going" },
            { email: "zainab@example.com", name: "Zainab Bello", status: "going" },
            { email: "ife@example.com", name: "Ife Eze", status: "going" },
            { email: "femi@example.com", name: "Femi Nwachukwu", status: "going" },
            { email: "kemi@example.com", name: "Kemi Ade", status: "going" },
            { email: "dayo@example.com", name: "Dayo Obi", status: "pending" },
          ],
        },
      ],
      taste: { genres: ["Silent", "Film noir", "Horror"], times: ["Late night"], onboarded: true },
      settings: {
        captions: true, captionSize: "M", audioDescription: false, reduceMotion: false, autoplayTrailers: true,
        quality: "auto", dataSaver: false, emailReminders: true, pushReminders: true, reminderLead: 30,
        friendsActivity: true, marketing: false,
      },
      readNotifications: [],
      region: "NG",
      freeUsed: 3, // Matinee free screenings used this month (Detour 2 Nov, The General, Charade party)

      signIn: (email) => set({ signedIn: true, email }),
      signOut: () => set({ signedIn: false }),
      verify: () => set({ verified: true }),
      addTicket: (screeningId, method, price) => {
        const sc = screeningById(screeningId);
        const paid = method === "card" || method === "transfer" || method === "ussd";
        const t: Ticket = {
          code: code(),
          screeningId,
          method,
          amount: price ? price.amount : paid ? sc?.price ?? 0 : 0,
          fee: price ? price.fee : paid ? sc?.fee ?? 0 : 0,
          createdAt: Date.now(),
          status: "confirmed",
        };
        set({ tickets: [t, ...get().tickets.filter((x) => x.screeningId !== screeningId)], waitlist: get().waitlist.filter((w) => w !== screeningId), freeUsed: get().freeUsed + (method === "rsvp" ? 1 : 0) });
        return t;
      },
      requestRefund: (c) => {
        set({ tickets: get().tickets.map((t) => (t.code === c ? { ...t, status: "refund-requested" } : t)) });
        // Pilot: Space admin approves, Paystack returns the money; mocked as a short delay
        setTimeout(() => set({ tickets: get().tickets.map((t) => (t.code === c ? { ...t, status: "refunded" } : t)) }), 6000);
      },
      joinWaitlist: (id) => set({ waitlist: Array.from(new Set([...get().waitlist, id])) }),
      leaveWaitlist: (id) => set({ waitlist: get().waitlist.filter((w) => w !== id) }),
      setRegion: (region) => set({ region }),
      toggleList: (id) => {
        const l = get().myList;
        set({ myList: l.includes(id) ? l.filter((x) => x !== id) : [id, ...l] });
      },
      toggleReminder: (id) => {
        const r = get().reminders;
        set({ reminders: r.includes(id) ? r.filter((x) => x !== id) : [...r, id] });
      },
      subscribe: () => set({ plan: "premiere", planRenewsAt: wat(12, 28, 12), planCancelled: false }),
      cancelRenewal: () => set({ planCancelled: true }),
      resumeRenewal: () => set({ planCancelled: false }),
      host: (h) => set({ hosted: [h, ...get().hosted] }),
      updateHosted: (id, fn) => set({ hosted: get().hosted.map((h) => (h.id === id ? fn(h) : h)) }),
      cancelHosted: (id) => set({ hosted: get().hosted.filter((h) => h.id !== id) }),
      setTaste: (t) => set({ taste: { ...get().taste, ...t } }),
      setSetting: (k, v) => set({ settings: { ...get().settings, [k]: v } }),
      markRead: (ids) => set({ readNotifications: Array.from(new Set([...get().readNotifications, ...ids])) }),
    }),
    {
      name: "space-viewer",
      version: 3,
      migrate: () => undefined as unknown as State, // reset to fresh seed data on schema change
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
    },
  ),
);

/** True once persisted state has loaded from storage (always false on the server). */
export function useHydrated() {
  return useSyncExternalStore(
    (cb) => useStore.persist.onFinishHydration(cb),
    () => useStore.persist.hasHydrated(),
    () => false,
  );
}

/** A scheduled screening, or a private one the viewer created in Host. */
export function useScreening(id: string): Screening | undefined {
  const hosted = useStore((s) => s.hosted.find((h) => h.id === id));
  const base = screeningById(id);
  if (base) return base;
  if (!hosted) return undefined;
  return {
    id: hosted.id,
    filmId: hosted.filmId,
    startsAt: hosted.startsAt,
    admission: "private",
    capacity: 10,
    taken: hosted.guests.filter((g) => g.status === "going").length + 1,
    label: "Private · You're hosting",
    host: "Ada",
  };
}

/** Ticket for a screening, if the viewer holds one. */
export function useTicketFor(screeningId: string) {
  return useStore((s) => s.tickets.find((t) => t.screeningId === screeningId && t.status !== "refunded"));
}

/** Can the viewer enter this screening without paying? */
export function useAdmission(screeningId: string) {
  const ticket = useTicketFor(screeningId);
  const plan = useStore((s) => s.plan);
  const hosted = useStore((s) => s.hosted.some((h) => h.id === screeningId));
  const sc = screeningById(screeningId);
  if (!sc) return { admitted: false, reason: "missing" as const };
  if (ticket || hosted) return { admitted: true, reason: "ticket" as const, ticket };
  if (sc.admission === "plan" && plan === "premiere") return { admitted: true, reason: "plan" as const };
  if (sc.admission === "ticket" && plan === "premiere") return { admitted: true, reason: "plan" as const };
  return { admitted: false, reason: sc.admission };
}
