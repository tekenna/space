"use client";

import { CreditCard, Download, Plus, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Modal } from "@/components/ui/overlays";
import { Field, Status } from "@/components/ui/primitives";
import { AccountTabs, Crumbs } from "@/components/viewer/account-tabs";
import { ticketTitle } from "@/lib/api";
import { useNow } from "@/lib/clock";
import { pastOrders, plans, screeningById } from "@/lib/data";
import { fmtDay, naira } from "@/lib/format";
import { useHydrated, useStore } from "@/lib/store";

type Row = { id: string; date: number; item: string; kind: string; method: string; status: "paid" | "pending" | "refunded" | "free" | "failed" | "refund-requested"; amount: number; code?: string; refundable?: boolean };

const statusUi: Record<Row["status"], [React.ComponentProps<typeof Status>["tone"], string]> = {
  paid: ["ok", "Paid"],
  free: ["ok", "Free"],
  pending: ["warn", "Pending"],
  "refund-requested": ["warn", "Refund requested"],
  refunded: ["idle", "Refunded"],
  failed: ["bad", "Failed, retried"],
};

const methodLabel = { card: "Visa ••4081", transfer: "Bank transfer", ussd: "USSD", plan: "Premiere", rsvp: "—", invite: "Invite" } as const;

export function OrdersView() {
  const now = useNow();
  const hydrated = useHydrated();
  const tickets = useStore((s) => s.tickets);
  const plan = useStore((s) => s.plan);
  const requestRefund = useStore((s) => s.requestRefund);
  const [q, setQ] = useState("");
  const [range, setRange] = useState("90");
  const [receipt, setReceipt] = useState<Row | null>(null);
  const [card, setCard] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const fromTickets: Row[] = tickets.map((t) => {
      const sc = screeningById(t.screeningId);
      return {
        id: t.code,
        code: t.code,
        date: t.createdAt,
        item: ticketTitle(t.screeningId).title,
        kind: t.method === "rsvp" ? "RSVP" : t.method === "invite" ? "invite" : t.method === "plan" ? "included" : ticketTitle(t.screeningId).kind,
        method: methodLabel[t.method],
        status: t.status === "refund-requested" ? "refund-requested" : t.status === "refunded" ? "refunded" : t.amount ? "paid" : "free",
        amount: t.amount + t.fee,
        refundable: t.amount > 0 && t.status === "confirmed" && !!sc && sc.startsAt - now > 24 * 3600_000,
      };
    });
    const sub: Row[] = plan === "premiere" ? [{ id: "sub", date: now, item: "Premiere", kind: "monthly", method: "Visa ••4081", status: "paid", amount: plans.premiere.price }] : [];
    return [...fromTickets, ...sub, ...pastOrders.map((o) => ({ ...o }))].sort((a, b) => b.date - a.date);
  }, [tickets, plan, now]);

  const visible = rows.filter((r) => (!q || r.item.toLowerCase().includes(q.toLowerCase())) && now - r.date < Number(range) * 86400_000);

  const csv = () => {
    const lines = [["Date", "Item", "Type", "Paid with", "Status", "Amount (NGN)"], ...visible.map((r) => [fmtDay(r.date), r.item, r.kind, r.method, statusUi[r.status][1], (r.amount / 100).toFixed(2)])];
    const url = URL.createObjectURL(new Blob([lines.map((l) => l.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: "space-orders.csv" }).click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="page flex flex-col gap-7" style={{ paddingTop: 104 }}>
      <div className="flex flex-col gap-2.5">
        <Crumbs items={[{ label: "Account", href: "/account" }, { label: "Orders & receipts" }]} />
        <h1 className="display text-[30px] md:text-[36px]">Orders &amp; receipts</h1>
      </div>
      <AccountTabs />
      <div className="flex flex-wrap items-center gap-3">
        <label className="sp-search flex-1 md:max-w-[360px]">
          <Search className="sp-icon" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search orders" aria-label="Search orders" className="min-w-0 flex-1 bg-transparent text-ink outline-none" />
        </label>
        <select className="sp-select" value={range} onChange={(e) => setRange(e.target.value)} aria-label="Period">
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
          <option value="365">Last 12 months</option>
        </select>
        <span className="flex-1" />
        <Button size="sm" onClick={csv}><Download className="sp-icon" />Download all (CSV)</Button>
      </div>

      <div className="panel overflow-x-auto p-5">
        <table className="sp-table" style={{ minWidth: 720 }}>
          <thead>
            <tr><th>Date</th><th>Item</th><th>Paid with</th><th>Status</th><th className="num">Amount</th><th /></tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {hydrated &&
                visible.map((r, k) => (
                  <motion.tr key={r.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: k * 0.03 }}>
                    <td className="whitespace-nowrap">{fmtDay(r.date).split(" ").slice(1).join(" ")}</td>
                    <td><b>{r.item}</b> · {r.kind}</td>
                    <td className="text-ink-muted">{r.method}</td>
                    <td><Status tone={statusUi[r.status][0]}>{statusUi[r.status][1]}</Status></td>
                    <td className="num">{naira(r.amount)}</td>
                    <td className="whitespace-nowrap text-right">
                      {r.status !== "free" && <button type="button" className="sp-btn sp-btn--ghost sp-btn--sm" onClick={() => setReceipt(r)}>{r.status === "refunded" ? "Refund note" : r.status === "paid" ? "Receipt" : "Details"}</button>}
                      {r.refundable && <button type="button" className="sp-btn sp-btn--ghost sp-btn--sm" style={{ color: "var(--live)" }} onClick={() => { requestRefund(r.code!); toast("Refund requested", { description: "Most refunds land in 3–5 working days." }); }}>Refund</button>}
                    </td>
                  </motion.tr>
                ))}
            </AnimatePresence>
          </tbody>
        </table>
        {hydrated && visible.length === 0 && <p className="py-10 text-center text-ink-muted">No orders match.</p>}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="panel flex flex-col gap-4 p-6">
          <span className="eyebrow">Payment methods</span>
          <div className="flex items-center gap-4">
            <span className="grid h-10 w-14 place-items-center rounded-md text-[12px] font-extrabold tracking-wider" style={{ background: "#1a1f71", color: "#fff" }}>VISA</span>
            <div className="flex flex-1 flex-col"><b>Visa ending 4081</b><span className="text-[12px]" style={{ color: "#f0c04a" }}>Expires 12/26 · before your next renewal</span></div>
            <Button size="sm" onClick={() => setCard(true)}>Update</Button>
          </div>
          <Button size="sm" variant="ghost" style={{ alignSelf: "flex-start" }} onClick={() => setCard(true)}><Plus className="sp-icon" />Add a method</Button>
        </div>
        <div className="panel flex flex-col items-start gap-3 p-6">
          <span className="eyebrow">Need help with an order?</span>
          <span className="text-[14px] text-ink-muted">Refunds follow each screening&apos;s policy. Payments still pending after 24 hours are reconciled automatically.</span>
          <ButtonLink size="sm" href="/help">Contact support</ButtonLink>
        </div>
      </div>

      <Modal open={!!receipt} onOpenChange={(v) => !v && setReceipt(null)} title={receipt?.status === "refunded" ? "Refund note" : "Receipt"} footer={<><Button onClick={() => window.print()}>Print</Button><Button variant="primary" onClick={() => setReceipt(null)}>Done</Button></>}>
        {receipt && (
          <dl className="mt-4 flex flex-col gap-2.5 text-[14px]">
            {[["Item", `${receipt.item} · ${receipt.kind}`], ["Date", fmtDay(receipt.date)], ["Paid with", receipt.method], ["Reference", receipt.code ?? `PSK-${receipt.id.toUpperCase()}`], ["Status", statusUi[receipt.status][1]], ["Total", naira(receipt.amount)]].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-line pb-2.5 last:border-0"><dt className="text-ink-faint">{k}</dt><dd className="m-0 text-right text-ink">{v}</dd></div>
            ))}
            {receipt.status === "refunded" && <p className="m-0 text-[13px]">Refunded to Visa ••4081 on 16 Nov. It can take 3–5 working days to show.</p>}
          </dl>
        )}
      </Modal>

      <Modal open={card} onOpenChange={setCard} title="Update your card" description="Cards are saved by Paystack. Space never sees your full card number." footer={<Button variant="primary" onClick={() => { setCard(false); toast.success("Card updated"); }}>Save card</Button>}>
        <div className="mt-4 flex flex-col gap-3.5">
          <Field label="Card number"><span className="relative flex"><input className="sp-input sp-mono flex-1" placeholder="0000 0000 0000 0000" inputMode="numeric" /><CreditCard className="sp-icon absolute right-3 top-3.5 text-ink-faint" /></span></Field>
          <div className="grid grid-cols-2 gap-3"><Field label="Expiry"><input className="sp-input sp-mono" placeholder="MM / YY" /></Field><Field label="CVV"><input className="sp-input sp-mono" placeholder="123" /></Field></div>
        </div>
      </Modal>
    </main>
  );
}
