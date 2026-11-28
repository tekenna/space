"use client";

import { motion } from "motion/react";
import { Badge, Kv } from "@/components/ui/primitives";
import { films, LOBBY_MS, type Screening } from "@/lib/data";
import { fmtDay, fmtTime, naira } from "@/lib/format";
import type { Ticket } from "@/lib/store";

export function TicketStub({ sc, ticket, children, badges, stub }: { sc: Screening; ticket?: Ticket; children?: React.ReactNode; badges?: React.ReactNode; stub?: React.ReactNode }) {
  const film = films[sc.filmId];
  return (
    <motion.div
      className="sp-ticket"
      style={{ width: "auto" }}
      initial={{ opacity: 0, rotateX: -12, y: 20 }}
      animate={{ opacity: 1, rotateX: 0, y: 0 }}
      transition={{ type: "spring", stiffness: 200, damping: 22 }}
      whileHover={{ y: -2 }}
    >
      <div className="sp-ticket__art hidden sm:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={film.poster} alt="" />
      </div>
      <div className="sp-ticket__main" style={{ gap: 14, minWidth: 0 }}>
        <div className="flex flex-wrap gap-2">{badges ?? <Badge tone="free">Confirmed</Badge>}</div>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 24, lineHeight: 1.05, letterSpacing: "-.025em" }}>{film.title}</div>
        <dl className="m-0 flex flex-wrap gap-x-7 gap-y-2">
          <Kv k="Date" v={fmtDay(sc.startsAt)} />
          <Kv k="Lobby" v={fmtTime(sc.startsAt - LOBBY_MS)} />
          <Kv k="Film" v={fmtTime(sc.startsAt)} />
        </dl>
        {children}
      </div>
      <div className="sp-ticket__stub">
        {stub ?? (
          <>
            <Kv k="Admit" v="One" />
            <Kv k="Paid" v={!ticket ? "—" : ticket.method === "rsvp" ? "Free" : ticket.method === "plan" ? "Plan" : naira(ticket.amount + ticket.fee)} />
            <Kv k="Code" v={ticket?.code ?? "—"} mono />
          </>
        )}
      </div>
    </motion.div>
  );
}

/** RFC 5545 calendar file for a screening */
export function downloadIcs(sc: Screening) {
  const film = films[sc.filmId];
  const f = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Space//Screenings//EN",
    "BEGIN:VEVENT",
    `UID:${sc.id}@space`,
    `DTSTAMP:${f(Date.now())}`,
    `DTSTART:${f(sc.startsAt - LOBBY_MS)}`,
    `DTEND:${f(sc.startsAt + film.runtime * 60_000)}`,
    `SUMMARY:${film.title} on Space`,
    `DESCRIPTION:Lobby opens 15 minutes before. ${window.location.origin}/screenings/${sc.id}/lobby`,
    "BEGIN:VALARM",
    "TRIGGER:-PT30M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${film.title} starts soon`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${sc.id}.ics` });
  a.click();
  URL.revokeObjectURL(url);
}
