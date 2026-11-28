"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, ChevronDown, CreditCard, PlayCircle, Search, Shield, Ticket, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { Accordion } from "radix-ui";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/primitives";
import { films, screenings } from "@/lib/data";
import { fmtDay, fmtTime } from "@/lib/format";
import { useStore } from "@/lib/store";

const topics = [
  { Icon: Ticket, t: "Tickets & refunds", d: "Refund rules, failed payments, receipts" },
  { Icon: PlayCircle, t: "Playback & sync", d: "Buffering, sound, captions, browsers" },
  { Icon: Users, t: "Watch parties", d: "Hosting, invites, voice and camera" },
  { Icon: CreditCard, t: "Membership", d: "Plans, renewals, cancelling" },
  { Icon: Shield, t: "Safety & reporting", d: "Room rules, reporting people" },
  { Icon: Building2, t: "For organizers", d: "Workspaces, events, payouts" },
];

const faqs = [
  { q: "Why can't I pause a screening?", a: "Public screenings play for everyone at once from one server clock, so nobody can pause, rewind or skip. If you step away, you come back to where the room is.", topic: "Playback & sync" },
  { q: "I paid but didn't get a ticket", a: "Your seat is confirmed only after Paystack verifies the payment. Most confirm within a minute. If it's still pending after 24 hours we reconcile it automatically and either issue the ticket or refund you.", topic: "Tickets & refunds" },
  { q: "How do I join a watch party from an invite?", a: "Open the invite link and sign in with the email it was sent to. Invite links only work for that person and expire after the screening.", topic: "Watch parties" },
  { q: "The film is out of sync with my friends", a: "Players correct small drift silently and jump back if they fall more than 2 seconds behind. If it keeps happening, reload the page; you'll rejoin at the shared playhead.", topic: "Playback & sync" },
  { q: "How refunds work for cancelled events", a: "If an organizer cancels, everyone with a ticket is refunded to their original payment method. Rescheduled events keep your ticket valid, or you can ask for a refund until the day before.", topic: "Tickets & refunds" },
  { q: "What happens if I cancel Premiere?", a: "Renewal stops and you keep Premiere until the end of the period you paid for. Tickets you bought separately stay valid.", topic: "Membership" },
  { q: "How do I report someone in a room?", a: "Hover the message and choose Report. Moderators can mute or remove people; you can also mute someone just for yourself.", topic: "Safety & reporting" },
];

const schema = z.object({ kind: z.string(), screening: z.string(), details: z.string().min(10, "A few more words help us find the problem"), diagnostics: z.boolean() });

export function HelpView() {
  const tickets = useStore((s) => s.tickets);
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const mine = tickets.map((t) => screenings.find((s) => s.id === t.screeningId)).filter(Boolean) as typeof screenings;
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { kind: "Playback stopped or buffered", screening: mine[0]?.id ?? "", details: "", diagnostics: true } });
  const shown = faqs.filter((f) => (!topic || f.topic === topic) && (!q || (f.q + f.a).toLowerCase().includes(q.toLowerCase())));

  return (
    <main style={{ paddingTop: 68 }}>
      <div style={{ background: "linear-gradient(180deg,#1a1408,#000)" }}>
        <div className="page flex flex-col gap-5" style={{ paddingBottom: 48 }}>
          <h1 className="display text-[36px] md:text-[48px]">How can we help?</h1>
          <label className="sp-search max-w-[640px]" style={{ height: 56 }}>
            <Search className="sp-icon" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder='Search help, e.g. "refund", "captions", "invite"' aria-label="Search help" className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none" />
          </label>
        </div>
      </div>
      <div className="page flex flex-col gap-12" style={{ paddingTop: 8 }}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map(({ Icon, t, d }, k) => (
            <motion.button key={t} type="button" onClick={() => setTopic(topic === t ? null : t)} aria-pressed={topic === t} className="panel flex items-center gap-4 p-5 text-left" style={{ cursor: "pointer", color: "var(--ink)", borderColor: topic === t ? "var(--marquee)" : undefined }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.04 }} whileHover={{ y: -2 }}>
              <span className="grid h-11 w-11 flex-none place-items-center rounded-full" style={{ background: "var(--marquee-soft)", color: "var(--marquee)" }}><Icon className="sp-icon" /></span>
              <span className="flex flex-col"><b>{t}</b><span className="text-[13px] text-ink-muted">{d}</span></span>
            </motion.button>
          ))}
        </div>

        <div className="flex flex-col gap-10 lg:flex-row">
          <section className="flex flex-1 flex-col gap-3">
            <h2 className="m-0 text-[22px] font-bold">{topic ?? (q ? "Results" : "Popular right now")}</h2>
            <Accordion.Root type="single" collapsible className="flex flex-col">
              {shown.map((f) => (
                <Accordion.Item key={f.q} value={f.q} className="border-b border-line">
                  <Accordion.Header asChild>
                    <h3 className="m-0">
                      <Accordion.Trigger className="group flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-semibold" style={{ background: "none", border: 0, color: "var(--ink)", cursor: "pointer" }}>
                        {f.q}
                        <ChevronDown className="sp-icon transition-transform duration-200 group-data-[state=open]:rotate-180" />
                      </Accordion.Trigger>
                    </h3>
                  </Accordion.Header>
                  <Accordion.Content className="overflow-hidden data-[state=closed]:animate-[collapse_.2s_ease-out] data-[state=open]:animate-[expand_.25s_ease-out]">
                    <p className="m-0 pb-4 text-[14px] leading-[22px] text-ink-muted">{f.a}</p>
                  </Accordion.Content>
                </Accordion.Item>
              ))}
            </Accordion.Root>
            {shown.length === 0 && <p className="text-ink-muted">No articles match. Try a different word, or send us a report.</p>}
            <Link href="/help/states" className="panel mt-4 flex items-center gap-4 p-5 no-underline" style={{ color: "var(--ink)" }}>
              <span className="grid h-11 w-11 flex-none place-items-center rounded-full" style={{ background: "var(--marquee-soft)", color: "var(--marquee)" }}><Ticket className="sp-icon" /></span>
              <span className="flex flex-1 flex-col"><b>Why can&apos;t I join?</b><span className="text-[13px] text-ink-muted">Every admission, payment and player message explained, with what to do next.</span></span>
              <ChevronDown className="sp-icon -rotate-90" />
            </Link>
          </section>

          <section aria-label="Report a problem" className="panel flex w-full flex-col gap-4 p-6 lg:w-[460px]">
            <h2 className="m-0 text-[20px] font-bold">Report a problem</h2>
            <AnimatePresence mode="wait">
              {sent ? (
                <motion.div key="sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col gap-3">
                  <b style={{ color: "var(--success)" }}>Report sent · ref SUP-20419</b>
                  <span className="text-[14px] text-ink-muted">We reply by email, usually within a day.</span>
                  <Button size="sm" style={{ alignSelf: "flex-start" }} onClick={() => { setSent(false); form.reset(); }}>Send another</Button>
                </motion.div>
              ) : (
                <motion.form key="form" className="flex flex-col gap-4" onSubmit={form.handleSubmit(async () => { await new Promise((r) => setTimeout(r, 700)); setSent(true); toast.success("Thanks, we're on it"); })}>
                  <Field label="What went wrong?">
                    <select className="sp-select" {...form.register("kind")}>
                      <option>Playback stopped or buffered</option><option>Payment or ticket</option><option>Someone in a room</option><option>Something else</option>
                    </select>
                  </Field>
                  <Field label="Which screening?">
                    <select className="sp-select" {...form.register("screening")}>
                      {mine.map((s) => <option key={s.id} value={s.id}>{films[s.filmId].title} · {fmtDay(s.startsAt)}, {fmtTime(s.startsAt)}</option>)}
                      <option value="">Not about a screening</option>
                    </select>
                  </Field>
                  <Field label="Tell us more" error={form.formState.errors.details?.message}>
                    <textarea className="sp-textarea" placeholder="Picture froze at about 0:52 and came back 30 seconds later." {...form.register("details")} />
                  </Field>
                  <label className="sp-check"><input type="checkbox" {...form.register("diagnostics")} />Attach playback diagnostics (browser, connection, player logs)</label>
                  <Button type="submit" variant="primary" loading={form.formState.isSubmitting}>Send report</Button>
                  <span className="text-[12px] text-ink-faint">We reply by email, usually within a day.</span>
                </motion.form>
              )}
            </AnimatePresence>
          </section>
        </div>
      </div>
    </main>
  );
}
