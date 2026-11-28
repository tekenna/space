"use client";

import { Building2, Check, ChevronDown, ChevronRight, X } from "lucide-react";
import { motion } from "motion/react";
import { Accordion } from "radix-ui";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { plans } from "@/lib/data";
import { naira } from "@/lib/format";
import { useStore } from "@/lib/store";

const rows = [
  ["Free open screenings", "✓ limited", "✓"],
  ["Premium open screenings", "Buy a ticket each time", "✓ included"],
  ["Private watch parties", "—", "4 a month · 10 guests"],
  ["Voice & camera in private rooms", "—", "✓"],
  ["Single tickets", "✓", "✓"],
  ["Live business events", "Ticket from organizer", "Ticket from organizer"],
];

const faqs = [
  ["What happens if I cancel?", "Renewal stops and you keep Premiere until the end of the period you paid for. Tickets you bought separately stay valid."],
  ["What if a payment fails?", "We email you and keep your plan for a short grace period. If it still fails, you move to Matinee; single tickets you own are kept."],
  ["Do business events come with Premiere?", "No. Organizers sell their own tickets. Premiere covers Space's own premium screenings and private watch parties."],
  ["Which payment methods work?", "Cards, bank transfer and USSD through Paystack, charged in naira."],
];

const ease = [0.2, 0.8, 0.2, 1] as const;

export function PlansView() {
  const plan = useStore((s) => s.plan);
  return (
    <main className="page flex flex-col gap-14" style={{ paddingTop: 110 }}>
      <motion.div className="flex max-w-[720px] flex-col gap-3" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ease }}>
        <span className="sp-overline">Membership</span>
        <h1 className="m-0 text-[38px] md:text-[56px]" style={{ fontFamily: "var(--font-display)", fontWeight: 800, lineHeight: 1.04, letterSpacing: "-.03em" }}>Every premiere. Your own screenings.</h1>
        <p className="m-0 text-[17px] text-ink-muted">Start free. Upgrade when you want premium screenings and watch parties. Cancel any time.</p>
      </motion.div>

      <div className="flex flex-col gap-5 md:flex-row">
        <motion.div className="sp-plan" style={{ width: "auto", flex: 1, maxWidth: 420 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, ease }}>
          <span className="sp-overline" style={{ color: "var(--ink-faint)" }}>Free</span>
          <div className="sp-plan__name">{plans.free.name}</div>
          <div className="sp-plan__price">{naira(0)} <small>/ month</small></div>
          <ul>
            {["Free open screenings, within monthly limits", "Buy single tickets for premium screenings", "Chat and reactions in public rooms"].map((x) => <li key={x}><Check className="sp-icon" style={{ width: 16, height: 16 }} />{x}</li>)}
            <li style={{ color: "#6b6b6b" }} aria-label="Not included: host private watch parties"><X className="sp-icon" style={{ width: 16, height: 16, color: "#6b6b6b" }} />Host private watch parties</li>
          </ul>
          <span className="sp-btn" style={{ marginTop: "auto", pointerEvents: "none", opacity: plan === "free" ? 1 : 0.6 }}>{plan === "free" ? "Your current plan" : "Included"}</span>
        </motion.div>
        <motion.div className="sp-plan is-featured" style={{ width: "auto", flex: 1, maxWidth: 420 }} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, ease }} whileHover={{ y: -4 }}>
          <Badge tone="premium" style={{ alignSelf: "flex-start" }}>Recommended</Badge>
          <span className="sp-overline">Paid</span>
          <div className="sp-plan__name">{plans.premiere.name}</div>
          <div className="sp-plan__price">{naira(plans.premiere.price)} <small>/ month</small></div>
          <ul>
            {["Every premium open screening, no ticket needed", "Host 4 private watch parties a month, up to 10 guests", "Voice and camera with friends in private rooms", "Everything in Matinee"].map((x) => <li key={x}><Check className="sp-icon" style={{ width: 16, height: 16 }} />{x}</li>)}
          </ul>
          {plan === "premiere" ? <ButtonLink href="/account/plan" size="lg">Manage Premiere</ButtonLink> : <ButtonLink href="/plans/checkout" variant="primary" size="lg">Upgrade to Premiere</ButtonLink>}
          <span className="text-[12px] text-ink-faint">Billed monthly in NGN. Fees and total shown before you pay.</span>
        </motion.div>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="m-0 text-[24px] font-bold">Compare plans</h2>
        <div className="panel overflow-x-auto p-5">
          <table className="sp-table" style={{ minWidth: 560 }}>
            <thead><tr><th>Feature</th><th>Matinee</th><th>Premiere</th></tr></thead>
            <tbody>
              {rows.map(([f, a, b], k) => (
                <motion.tr key={f} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: k * 0.04 }}>
                  <td>{f}</td><td className="text-ink-muted">{a}</td><td style={{ color: b.startsWith("✓") ? "var(--marquee)" : undefined }}>{b}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex max-w-[820px] flex-col gap-2">
        <h2 className="m-0 mb-2 text-[24px] font-bold">Questions</h2>
        <Accordion.Root type="single" collapsible defaultValue={faqs[0][0]}>
          {faqs.map(([q, a]) => (
            <Accordion.Item key={q} value={q} className="border-b border-line">
              <Accordion.Trigger className="group flex w-full items-center justify-between py-4 text-left text-[16px] font-semibold" style={{ background: "none", border: 0, color: "var(--ink)", cursor: "pointer" }}>
                {q}
                <ChevronDown className="sp-icon transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </Accordion.Trigger>
              <Accordion.Content className="overflow-hidden data-[state=closed]:animate-[collapse_.2s_ease-out] data-[state=open]:animate-[expand_.25s_ease-out]">
                <p className="m-0 pb-4 text-[15px] leading-[23px] text-ink-muted">{a}</p>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </section>

      <a href={process.env.NEXT_PUBLIC_BUSINESS_URL ?? "http://localhost:3002"} className="panel flex items-center gap-4 p-6 no-underline" style={{ color: "var(--ink)" }}>
        <span className="grid h-12 w-12 place-items-center rounded-full" style={{ background: "var(--marquee-soft)", color: "var(--marquee)" }}><Building2 className="sp-icon" /></span>
        <div className="flex flex-1 flex-col"><b>Run a cinema, festival or venue?</b><span className="text-[14px] text-ink-muted">Space for Business: sell tickets and broadcast live events to your audience.</span></div>
        <ChevronRight className="sp-icon" />
      </a>
    </main>
  );
}
