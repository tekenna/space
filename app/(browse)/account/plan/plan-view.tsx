"use client";

import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, ButtonLink } from "@/components/ui/button";
import { Panel } from "@/components/ui/primitives";
import { AccountTabs, Crumbs } from "@/components/viewer/account-tabs";
import { plans } from "@/lib/data";
import { fmtDay, naira } from "@/lib/format";
import { useHydrated, useStore } from "@/lib/store";

const reasons = ["Too expensive", "Not enough screenings at times that suit me", "I only watch with friends occasionally", "Playback or sync problems", "Something else"];

export function PlanView() {
  const hydrated = useHydrated();
  const plan = useStore((s) => s.plan);
  const renews = useStore((s) => s.planRenewsAt);
  const cancelled = useStore((s) => s.planCancelled);
  const cancelRenewal = useStore((s) => s.cancelRenewal);
  const resume = useStore((s) => s.resumeRenewal);
  const hosted = useStore((s) => s.hosted);
  const [reason, setReason] = useState(reasons[1]);
  const [busy, setBusy] = useState(false);
  const until = renews ? fmtDay(renews).split(" ").slice(1).join(" ") : "28 Dec";

  if (hydrated && plan !== "premiere")
    return (
      <main className="page flex flex-col gap-7" style={{ paddingTop: 104 }}>
        <h1 className="display text-[30px] md:text-[36px]">Plan &amp; billing</h1>
        <AccountTabs />
        <Panel title="Your plan" style={{ maxWidth: 560 }}>
          <b style={{ font: "800 28px var(--font-display)" }}>Matinee · free</b>
          <span className="text-ink-muted">Free open screenings within monthly limits, and single tickets for premium screenings.</span>
          <ButtonLink href="/plans" variant="primary" style={{ alignSelf: "flex-start" }}>Compare plans</ButtonLink>
        </Panel>
      </main>
    );

  return (
    <main className="page flex flex-col gap-7" style={{ paddingTop: 104 }}>
      <div className="flex flex-col gap-2.5">
        <Crumbs items={[{ label: "Account", href: "/account" }, { label: "Plan & billing", href: "/account/plan" }, { label: "Cancel Premiere" }]} />
        <h1 className="display text-[30px] md:text-[36px]">{cancelled ? "Premiere ends soon" : "Cancel Premiere?"}</h1>
      </div>
      <AccountTabs />

      <AnimatePresence mode="wait">
        {cancelled ? (
          <motion.div key="done" className="flex max-w-[640px] flex-col gap-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <div className="sp-alert sp-alert--success" style={{ maxWidth: "none" }}>
              <Check className="sp-icon" style={{ width: 20, height: 20 }} />
              <div>
                <div className="sp-alert__title">Renewal cancelled</div>
                <div className="sp-alert__text">You keep Premiere until {until}. We won&apos;t charge your card again.</div>
              </div>
            </div>
            <div className="flex gap-2.5">
              <Button variant="primary" onClick={() => { resume(); toast.success("Premiere will renew as normal"); }}>Resume Premiere</Button>
              <ButtonLink href="/account">Back to account</ButtonLink>
            </div>
          </motion.div>
        ) : (
          <motion.div key="form" className="flex flex-col items-start gap-10 lg:flex-row" exit={{ opacity: 0 }}>
            <div className="flex w-full flex-1 flex-col gap-8">
              <section className="flex flex-col gap-4">
                <h2 className="m-0 text-[20px] font-bold">Here&apos;s what changes</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  <Panel>
                    <span className="sp-overline" style={{ color: "var(--success)" }}>You keep</span>
                    {[<>Premiere until <b>{until}</b>, the end of the period you paid for</>, "Every single ticket you've bought", "Your list, reminders and history"].map((x, i) => (
                      <motion.span key={i} className="flex gap-2.5 text-[14px] text-ink-muted" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}><Check className="sp-icon mt-0.5" style={{ width: 16, height: 16, color: "var(--success)" }} />{x}</motion.span>
                    ))}
                  </Panel>
                  <Panel>
                    <span className="sp-overline" style={{ color: "#f0c04a" }}>From {until}</span>
                    {["Premium screenings need a ticket each time", `Your private screening${hosted.length === 1 ? "" : "s"} already booked stay${hosted.length === 1 ? "s" : ""}; new ones can't be scheduled`, "No voice or camera in rooms you host"].map((x, i) => (
                      <motion.span key={i} className="text-[14px] text-ink-muted" initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>— {x}</motion.span>
                    ))}
                  </Panel>
                </div>
              </section>
              <section className="flex flex-col gap-4">
                <h2 className="m-0 text-[20px] font-bold">Why are you leaving? (optional)</h2>
                <div className="flex flex-col gap-3" role="radiogroup">
                  {reasons.map((r) => (
                    <label key={r} className="sp-check"><input type="radio" name="why" checked={reason === r} onChange={() => setReason(r)} />{r}</label>
                  ))}
                </div>
                <textarea className="sp-textarea" placeholder="Anything we could do better?" style={{ maxWidth: 640 }} />
              </section>
              <div className="flex flex-wrap gap-2.5">
                <Button variant="danger" size="lg" loading={busy} onClick={async () => { setBusy(true); await new Promise((r) => setTimeout(r, 800)); setBusy(false); cancelRenewal(); toast("Renewal cancelled"); }}>Cancel renewal</Button>
                <ButtonLink size="lg" href="/account">Keep Premiere</ButtonLink>
              </div>
            </div>
            <aside className="flex w-full flex-col gap-4 lg:w-[380px]">
              <AnimatePresence mode="wait">
                <motion.div key={reason} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Panel title="Before you go" style={{ borderColor: "rgba(245,177,76,.45)" }}>
                    {reason === reasons[0] ? (
                      <>
                        <b>Premiere pays for itself at two premium screenings</b>
                        <span className="text-[14px] text-ink-muted">You watched three this month. Single tickets would have cost {naira(3 * 265000)}.</span>
                      </>
                    ) : reason === reasons[3] ? (
                      <>
                        <b>Let us look at your playback</b>
                        <span className="text-[14px] text-ink-muted">Send diagnostics from your last screening and our team will check what happened.</span>
                        <ButtonLink size="sm" href="/help" style={{ alignSelf: "flex-start" }}>Report a problem</ButtonLink>
                      </>
                    ) : (
                      <>
                        <b>There are 14 screenings at weekend late-night times this month</b>
                        <span className="text-[14px] text-ink-muted">Turn on reminders for your favourite slots and we&apos;ll tell you when something&apos;s on.</span>
                        <ButtonLink size="sm" href="/schedule" style={{ alignSelf: "flex-start" }}>See weekend late nights</ButtonLink>
                      </>
                    )}
                  </Panel>
                </motion.div>
              </AnimatePresence>
              <Panel title="Your plan">
                {[["Premiere", `${naira(plans.premiere.price)}/month`], ["Paid until", `${until} 2026`], ["Private screenings left", `${Math.max(0, 4 - hosted.length)} of 4`]].map(([k, v]) => (
                  <div key={k} className="flex justify-between text-[14px]"><span className="text-ink-muted">{k}</span><span>{v}</span></div>
                ))}
              </Panel>
            </aside>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
