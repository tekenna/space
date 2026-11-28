"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Copy, CreditCard, Lock, Smartphone } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/primitives";
import { AdmissionCard, stateIcons } from "@/components/viewer/states";
import { naira } from "@/lib/format";
import type { PayMethod } from "@/lib/store";

const luhn = (n: string) => {
  const d = n.replace(/\D/g, "");
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let x = Number(d[d.length - 1 - i]);
    if (i % 2) {
      x *= 2;
      if (x > 9) x -= 9;
    }
    sum += x;
  }
  return d.length >= 13 && sum % 10 === 0;
};

const cardSchema = z.object({
  // Test cards (…0002/…0051/…0077) are accepted alongside Luhn-valid numbers
  email: z.email("Add the part after @"),
  card: z.string().refine((v) => luhn(v) || /^4000 ?0000 ?0000 ?00(02|51|77)$/.test(v.trim()), "Check the card number"),
  expiry: z
    .string()
    .regex(/^(0[1-9]|1[0-2]) ?\/ ?\d{2}$/, "Use MM / YY")
    .refine((v) => {
      const [m, y] = v.split("/").map((s) => Number(s.trim()));
      return new Date(2000 + y, m, 1) > new Date(2026, 10, 1);
    }, "This card has expired"),
  cvv: z.string().regex(/^\d{3,4}$/, "3 or 4 digits"),
});
type CardForm = z.infer<typeof cardSchema>;

const fmtCard = (v: string) => v.replace(/\D/g, "").slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
const fmtExp = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)} / ${d.slice(2)}` : d;
};

export type PayResult = { ok: true } | { ok: false; code: "declined" | "pending" | "expired" | "sold-out" | "late"; message: string };

export function PaymentPanel({
  total,
  title,
  subtitle = "Payments are processed securely by Paystack.",
  onPay,
  heldMs,
  defaultEmail,
  onClose,
  cta = "Pay",
  note = "Your seat is confirmed only after payment is verified.",
  onLate,
}: {
  total: number;
  title: string;
  subtitle?: string;
  onPay: (method: PayMethod, email: string, card?: string) => Promise<PayResult>;
  heldMs?: number;
  defaultEmail: string;
  onClose?: React.ReactNode;
  cta?: string;
  note?: string;
  onLate?: () => void;
}) {
  const router = useRouter();
  const [method, setMethod] = useState<"card" | "transfer" | "ussd">("card");
  const [error, setError] = useState<PayResult | null>(null);
  const [busy, setBusy] = useState(false);
  const form = useForm<CardForm>({ resolver: zodResolver(cardSchema), defaultValues: { email: defaultEmail, card: "", expiry: "", cvv: "" }, mode: "onTouched" });
  const { register, handleSubmit, formState, setValue, getValues } = form;
  const expired = heldMs !== undefined && heldMs <= 0;

  const pay = async (m: PayMethod, card?: string) => {
    setBusy(true);
    setError(null);
    const r = await onPay(m, getValues("email"), card);
    setBusy(false);
    if (!r.ok) setError(r);
  };

  const held = heldMs !== undefined ? `${String(Math.floor(Math.max(0, heldMs) / 60000)).padStart(2, "0")}:${String(Math.floor((Math.max(0, heldMs) % 60000) / 1000)).padStart(2, "0")}` : null;

  return (
    <div className="flex flex-1 flex-col gap-6 px-5 py-7 md:px-10 md:py-9">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1.5">
          <h2 className="m-0 text-[24px] font-bold" style={{ letterSpacing: "-.01em" }}>{title}</h2>
          <span className="text-[14px] text-ink-faint">{subtitle}</span>
        </div>
        {onClose}
      </div>

      <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Payment method">
        {(
          [
            ["card", "Card", CreditCard],
            ["transfer", "Bank transfer", Building2],
            ["ussd", "USSD", Smartphone],
          ] as const
        ).map(([k, l, Icon]) => {
          const on = method === k;
          return (
            <motion.button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => { setMethod(k); setError(null); }}
              whileTap={{ scale: 0.96 }}
              style={{ position: "relative", height: 76, borderRadius: 14, border: on ? "2px solid var(--marquee)" : "1px solid #4a4a4a", background: on ? "#f5b14c14" : "var(--surface-300)", color: "var(--ink)", font: "700 14px var(--font-sans)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, cursor: "pointer" }}
            >
              <Icon className="sp-icon" style={{ width: 22, height: 22, color: on ? "var(--marquee)" : undefined }} />
              {l}
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {expired ? (
          <motion.div key="expired" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <AdmissionCard bare tone="warn" icon={stateIcons.waitlist} title="Your seat hold expired" body="We released the seat so someone else could book it. Start again and we'll hold a new one for 10 minutes if any are left." primary={{ label: "Hold a new seat", onClick: () => window.location.reload() }} />
          </motion.div>
        ) : error && !error.ok ? (
          <motion.div key="err" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {error.code === "late" ? (
              <AdmissionCard
                bare
                tone="bad"
                icon={stateIcons.late}
                title="Your payment arrived after the seat was released"
                body={<>We received {naira(total)} but the screening filled up while your bank processed it. We&apos;ve started a full refund; expect it in 3–5 working days.</>}
                primary={{ label: "Choose another time", onClick: () => onLate?.() }}
                secondary={{ label: "Refund details", onClick: () => router.push("/account/orders") }}
              />
            ) : error.code === "pending" ? (
              <AdmissionCard
                bare
                tone="warn"
                icon={stateIcons.pending}
                title="Confirming your payment"
                body="Paystack is confirming the payment with your bank. This usually takes under a minute. Don't close this page; we'll also email you."
                footer={<span className="sp-mono text-[12px] text-ink-faint">Checking… reference PSK-{48219}</span>}
                primary={{ label: "Check again", onClick: () => pay(method, "4084 0840 8408 4081") }}
              />
            ) : (
              <AdmissionCard
                bare
                tone="bad"
                icon={stateIcons.declined}
                title="Payment didn't go through"
                body={<>{error.message}{held && <> Your seat is held for another <b className="text-ink">{held}</b>.</>}</>}
                primary={{ label: "Try again", onClick: () => setError(null) }}
                secondary={{ label: "Pay by bank transfer", onClick: () => { setMethod("transfer"); setError(null); } }}
              />
            )}
          </motion.div>
        ) : method === "card" ? (
          <motion.form key="card" className="flex flex-col gap-5" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} onSubmit={handleSubmit((v) => pay("card", v.card))} noValidate>
            <Field label="Email for your receipt" error={formState.errors.email?.message}>
              <input className={`sp-input ${formState.errors.email ? "is-error" : ""}`} type="email" autoComplete="email" {...register("email")} />
            </Field>
            <Field label="Card number" error={formState.errors.card?.message} hint="Test: 4084 0840 8408 4081 · decline …0002 · pending …0077 · late …0051">
              <input className={`sp-input sp-mono ${formState.errors.card ? "is-error" : ""}`} inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" {...register("card", { onChange: (e) => setValue("card", fmtCard(e.target.value)) })} />
            </Field>
            <div className="grid grid-cols-2 gap-3.5">
              <Field label="Expiry" error={formState.errors.expiry?.message}>
                <input className={`sp-input sp-mono ${formState.errors.expiry ? "is-error" : ""}`} inputMode="numeric" autoComplete="cc-exp" placeholder="MM / YY" {...register("expiry", { onChange: (e) => setValue("expiry", fmtExp(e.target.value)) })} />
              </Field>
              <Field label="CVV" error={formState.errors.cvv?.message}>
                <input className={`sp-input sp-mono ${formState.errors.cvv ? "is-error" : ""}`} inputMode="numeric" autoComplete="cc-csc" placeholder="123" maxLength={4} {...register("cvv")} />
              </Field>
            </div>
            <Button type="submit" variant="primary" size="lg" loading={busy} style={{ marginTop: 4 }}>
              {busy ? "Verifying payment" : `${cta} ${naira(total)}`}
            </Button>
          </motion.form>
        ) : method === "transfer" ? (
          <motion.div key="transfer" className="flex flex-col gap-4" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
            <div className="panel flex flex-col gap-3 p-5">
              <span className="eyebrow">Transfer exactly</span>
              <b style={{ font: "800 30px var(--font-display)" }}>{naira(total)}</b>
              <CopyRow label="Account number" value="9930 2214 87" />
              <CopyRow label="Bank" value="Paystack-Titan" copy={false} />
              <span className="sp-hint">This account works for this order only and expires with your seat hold.</span>
            </div>
            <Button variant="primary" size="lg" loading={busy} onClick={() => pay("transfer")}>
              {busy ? "Checking for your transfer" : "I've sent the money"}
            </Button>
          </motion.div>
        ) : (
          <motion.div key="ussd" className="flex flex-col gap-4" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
            <div className="panel flex flex-col gap-3 p-5">
              <span className="eyebrow">Dial on the phone linked to your bank</span>
              <CopyRow label="GTBank" value={`*737*000*${Math.round(total / 100)}#`} />
              <CopyRow label="Access" value={`*901*000*${Math.round(total / 100)}#`} />
              <span className="sp-hint">Follow the prompts, then come back here.</span>
            </div>
            <Button variant="primary" size="lg" loading={busy} onClick={() => pay("ussd")}>
              {busy ? "Confirming with your bank" : "I've completed the USSD payment"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-center gap-2 text-[12px] text-ink-faint">
        <Lock className="sp-icon" style={{ width: 14, height: 14 }} />
        {note}
      </div>
    </div>
  );
}

function CopyRow({ label, value, copy = true }: { label: string; value: string; copy?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-ink-muted">{label}</span>
      <span className="flex items-center gap-2">
        <b className="sp-mono">{value}</b>
        {copy && (
          <button type="button" aria-label={`Copy ${label}`} className="sp-btn sp-btn--ghost sp-btn--icon sp-btn--sm" style={{ width: 32, height: 32 }} onClick={() => { navigator.clipboard?.writeText(value.replace(/\s/g, "")); toast("Copied"); }}>
            <Copy className="sp-icon" style={{ width: 16, height: 16 }} />
          </button>
        )}
      </span>
    </div>
  );
}
