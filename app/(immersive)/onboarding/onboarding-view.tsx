"use client";

import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Toggle } from "@/components/ui/primitives";
import { Logo } from "@/components/viewer/chrome";
import { filmList } from "@/lib/data";
import { useStore } from "@/lib/store";

const genres = ["Silent era", "Film noir", "Horror", "Comedy", "Romance", "Thriller", "Sci-fi", "Documentary", "Westerns", "Musicals", "Live scores", "Q&As & talks"];
const times = ["Weekday evenings", "Weekend nights", "Late night", "Weekend afternoons"];
const steps = ["Account", "Your taste", "Reminders"];
const ease = [0.2, 0.8, 0.2, 1] as const;

export function OnboardingView() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/";
  const setTaste = useStore((s) => s.setTaste);
  const settings = useStore((s) => s.settings);
  const setSetting = useStore((s) => s.setSetting);
  const [step, setStep] = useState(1);
  const [picked, setPicked] = useState<string[]>(["Silent era", "Film noir", "Horror", "Thriller", "Live scores"]);
  const [free, setFree] = useState<string[]>(["Weekend nights", "Late night"]);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const finish = () => {
    setTaste({ genres: picked, times: free, onboarded: true });
    router.replace(next);
  };

  return (
    <main className="flex min-h-screen">
      <div className="flex flex-1 flex-col gap-7 px-5 py-10 md:px-[72px] md:py-12">
        <Logo size={20} />
        <div className="sp-steps" aria-label="Progress">
          {steps.map((s, i) => (
            <div key={s} className="contents">
              {i > 0 && <motion.span className={`sp-step__line ${i <= step ? "is-done" : ""}`} style={{ width: 32 }} />}
              <div className={`sp-step ${i < step ? "is-done" : i === step ? "is-current" : ""}`} aria-current={i === step ? "step" : undefined}>
                <motion.span className="sp-step__dot" layout>
                  {i < step ? <Check className="sp-icon" style={{ width: 14, height: 14, strokeWidth: 3 }} /> : i + 1}
                </motion.span>
                <span className="hidem">{s}</span>
              </div>
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div key="taste" className="flex flex-col gap-7" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.35, ease }}>
              <div className="flex flex-col gap-2.5">
                <h1 className="m-0 text-[32px] md:text-[44px]" style={{ fontFamily: "var(--font-display)", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-.03em" }}>What do you like to watch together?</h1>
                <span className="text-[16px] text-ink-muted">Pick at least three. We&apos;ll fill your home page with screenings that match.</span>
              </div>
              <div className="flex max-w-[720px] flex-wrap gap-2.5">
                {genres.map((g, k) => {
                  const on = picked.includes(g);
                  return (
                    <motion.button
                      key={g}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(picked, setPicked, g)}
                      className={`sp-chip ${on ? "is-active" : ""}`}
                      style={{ height: 44, padding: "0 20px", fontSize: 14 }}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: k * 0.03 }}
                      whileTap={{ scale: 0.93 }}
                      layout
                    >
                      <AnimatePresence initial={false}>
                        {on && (
                          <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: "auto", opacity: 1 }} exit={{ width: 0, opacity: 0 }} style={{ display: "inline-flex", overflow: "hidden" }}>
                            <Check className="sp-icon" style={{ width: 16, height: 16, strokeWidth: 2.5 }} />
                          </motion.span>
                        )}
                      </AnimatePresence>
                      {g}
                    </motion.button>
                  );
                })}
              </div>
              <div className="flex max-w-[560px] flex-col gap-3.5 pt-2">
                <h2 className="m-0" style={{ font: "700 17px var(--font-display)", letterSpacing: "-.015em" }}>When are you usually free?</h2>
                <div className="flex flex-wrap gap-2">
                  {times.map((t) => (
                    <button key={t} type="button" aria-pressed={free.includes(t)} onClick={() => toggle(free, setFree, t)} className={`sp-chip ${free.includes(t) ? "is-active" : ""}`}>
                      {t}
                    </button>
                  ))}
                </div>
                <Field label="Your timezone" hint="All screening times are shown in this timezone.">
                  <select className="sp-select" defaultValue="WAT">
                    <option value="WAT">West Africa Time (WAT) · detected</option>
                    <option value="GMT">Greenwich Mean Time (GMT)</option>
                    <option value="EAT">East Africa Time (EAT)</option>
                  </select>
                </Field>
              </div>
            </motion.div>
          ) : (
            <motion.div key="reminders" className="flex max-w-[560px] flex-col gap-6" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.35, ease }}>
              <div className="flex flex-col gap-2.5">
                <h1 className="m-0 text-[32px] md:text-[44px]" style={{ fontFamily: "var(--font-display)", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-.03em" }}>Never miss the lights going down.</h1>
                <span className="text-[16px] text-ink-muted">We&apos;ll remind you before screenings you reserve. Change this any time in Settings.</span>
              </div>
              {(
                [
                  ["emailReminders", "Email reminders", "With a link straight to the lobby"],
                  ["pushReminders", "Browser notifications", "When the lobby opens"],
                  ["friendsActivity", "Friends' activity", "When friends reserve a screening you might like"],
                ] as const
              ).map(([k, l, d]) => (
                <label key={k} className="panel flex items-center justify-between gap-4 p-5">
                  <span className="flex flex-col">
                    <b>{l}</b>
                    <span className="text-[13px] text-ink-muted">{d}</span>
                  </span>
                  <Toggle checked={settings[k]} onChange={(v) => setSetting(k, v)} label={l} />
                </label>
              ))}
              <Field label="Remind me">
                <select className="sp-select" value={settings.reminderLead} onChange={(e) => setSetting("reminderLead", Number(e.target.value) as 15 | 30 | 60)}>
                  <option value={15}>15 minutes before</option>
                  <option value={30}>30 minutes before</option>
                  <option value={60}>1 hour before</option>
                </select>
              </Field>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-auto flex gap-3">
          {step === 1 ? (
            <Button variant="primary" size="lg" disabled={picked.length < 3} onClick={() => setStep(2)}>
              Continue · {picked.length} picked
            </Button>
          ) : (
            <Button variant="primary" size="lg" onClick={finish}>
              Start watching
            </Button>
          )}
          <Button variant="ghost" size="lg" onClick={finish}>
            Skip for now
          </Button>
        </div>
      </div>

      <div className="hidem relative w-[520px] overflow-hidden" style={{ background: "#0a0a0a" }} aria-hidden>
        <motion.div
          className="absolute grid grid-cols-3 gap-3"
          style={{ inset: "-40px -60px", rotate: -6, opacity: 0.75 }}
          animate={{ y: [0, -180, 0] }}
          transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
        >
          {[...filmList, ...filmList].map((f, i) => (
             
            <motion.img key={i} src={f.poster} alt="" className="w-full rounded-lg object-cover" style={{ aspectRatio: "2/3" }} animate={{ opacity: picked.some((g) => f.genres.some((fg) => g.toLowerCase().startsWith(fg.toLowerCase().slice(0, 4)))) ? 1 : 0.35 }} />
          ))}
        </motion.div>
        <div className="absolute inset-0" style={{ background: "linear-gradient(90deg,#000,rgba(0,0,0,.2) 40%,rgba(0,0,0,.6))" }} />
      </div>
    </main>
  );
}
