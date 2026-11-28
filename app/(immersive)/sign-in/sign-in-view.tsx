"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { OTPInput, type SlotProps } from "input-otp";
import { Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/primitives";
import { Logo } from "@/components/viewer/chrome";
import { films, screeningById } from "@/lib/data";
import { fmtTime } from "@/lib/format";
import { useStore } from "@/lib/store";

const schema = z.object({
  email: z.email("Add the part after @"),
  password: z.string().min(8, "At least 8 characters"),
});
type Form = z.infer<typeof schema>;
const ease = [0.2, 0.8, 0.2, 1] as const;

export function SignInView() {
  const params = useSearchParams();
  const router = useRouter();
  const next = params.get("next") ?? "/";
  const sc = params.get("s") ? screeningById(params.get("s")!) : undefined;
  const signIn = useStore((s) => s.signIn);
  const verify = useStore((s) => s.verify);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [step, setStep] = useState<"form" | "code">("form");
  const [show, setShow] = useState(false);
  const [code, setCode] = useState("");
  const [resend, setResend] = useState(42);
  const [busy, setBusy] = useState(false);
  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { email: "ada.okafor@example.com", password: "" }, mode: "onTouched" });

  useEffect(() => {
    if (step !== "code" || resend <= 0) return;
    const t = setTimeout(() => setResend((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [step, resend]);

  const submit = form.handleSubmit(async ({ email }) => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    setBusy(false);
    if (mode === "signup") {
      setStep("code");
      return;
    }
    signIn(email);
    toast.success("Welcome back, Ada");
    router.replace(next);
  });

  const social = async (provider: string) => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 600));
    signIn(form.getValues("email"));
    toast.success(`Signed in with ${provider}`);
    router.replace(next);
  };

  const confirmCode = async (v: string) => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    setBusy(false);
    if (v === "000000") {
      toast.error("That code didn't match. Check the latest email.");
      setCode("");
      return;
    }
    signIn(form.getValues("email"));
    verify();
    router.replace(`/onboarding?next=${encodeURIComponent(next)}`);
  };

  return (
    <main className="relative min-h-screen overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={sc ? films[sc.filmId].still ?? films[sc.filmId].poster : "/stills/charade.jpg"} alt="" className="hidem absolute inset-0 h-full w-full object-cover opacity-35" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/posters/metropolis.jpg" alt="" className="showm absolute left-0 top-0 h-[380px] w-full object-cover opacity-55" />
      <div className="hidem absolute inset-0" style={{ background: "linear-gradient(90deg,rgba(0,0,0,.2),rgba(0,0,0,.85) 55%)" }} />
      <div className="showm absolute left-0 top-0 h-[380px] w-full" style={{ background: "linear-gradient(0deg,#000 8%,rgba(0,0,0,.2))" }} />

      <div className="absolute left-6 top-12 md:left-16 md:top-10">
        <Logo size={22} />
      </div>
      <motion.div className="hidem absolute bottom-20 left-16 flex max-w-[440px] flex-col gap-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.7, ease }}>
        <h1 className="display text-[38px]">The lights go down.<br />Everyone presses play.</h1>
        <p className="m-0 text-[17px] leading-[26px] text-[#d6d6d6]">Scheduled screenings with a live room, private watch parties with friends, and live events from cinemas and creators.</p>
      </motion.div>

      <div className="relative flex min-h-screen items-end justify-center px-6 pb-10 pt-[230px] md:items-center md:justify-end md:px-24 md:pt-0">
        <AnimatePresence mode="wait">
          {step === "form" ? (
            <motion.form
              key={mode}
              onSubmit={submit}
              noValidate
              aria-label={mode === "signin" ? "Sign in" : "Create account"}
              className="flex w-full max-w-[420px] flex-col gap-4 md:rounded-xl md:border md:border-line md:p-10"
              style={{ background: "rgba(0,0,0,.82)" }}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.35, ease }}
            >
              <h1 className="showm display m-0 text-[36px]">Watch together,<br />right on time.</h1>
              <span className="showm -mt-1 text-[14px] leading-[21px] text-ink-muted">Sign in to reserve seats, join watch parties and get reminders.</span>
              <h2 className={`m-0 text-[28px] font-bold ${sc ? "" : "hidem"}`}>{mode === "signin" ? (sc ? "Sign in to reserve" : "Sign in") : "Create your account"}</h2>
              {sc && (
                <p className="-mt-2 mb-0 text-[14px] text-ink-muted">
                  You&apos;ll come back to <b className="text-ink">{films[sc.filmId].title}, {fmtTime(sc.startsAt)}</b> after signing in.
                </p>
              )}
              <Button type="button" variant="light" style={{ width: "100%" }} onClick={() => social("Google")} disabled={busy}>
                <span style={{ font: "800 16px var(--font-sans)" }}>G</span>Continue with Google
              </Button>
              <Button type="button" style={{ width: "100%" }} onClick={() => social("Apple")} disabled={busy}>
                Continue with Apple
              </Button>
              <div className="flex items-center gap-3 text-[12px] text-ink-faint">
                <span className="h-px flex-1 bg-line" />
                or with email
                <span className="h-px flex-1 bg-line" />
              </div>
              <Field label="Email" error={form.formState.errors.email?.message}>
                <input className={`sp-input ${form.formState.errors.email ? "is-error" : ""}`} type="email" autoComplete="email" {...form.register("email")} />
              </Field>
              <Field
                label={
                  <span className="flex justify-between">
                    Password
                    {mode === "signin" && (
                      <button type="button" onClick={() => toast("We sent a reset link to your email")} style={{ font: "500 13px var(--font-sans)", color: "var(--ink-muted)", background: "none", border: 0, cursor: "pointer" }}>
                        Forgot?
                      </button>
                    )}
                  </span>
                }
                error={form.formState.errors.password?.message}
                hint={mode === "signup" ? "At least 8 characters" : undefined}
              >
                <span className="relative flex">
                  <input className={`sp-input flex-1 ${form.formState.errors.password ? "is-error" : ""}`} style={{ paddingRight: 48 }} type={show ? "text" : "password"} autoComplete={mode === "signin" ? "current-password" : "new-password"} {...form.register("password")} />
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="absolute right-1 top-1 grid h-[38px] w-[38px] place-items-center" style={{ background: "none", border: 0, color: "var(--ink-muted)", cursor: "pointer" }}>
                    {show ? <EyeOff className="sp-icon" /> : <Eye className="sp-icon" />}
                  </button>
                </span>
              </Field>
              <Button type="submit" variant="primary" size="lg" loading={busy}>
                <span className="hidem">{mode === "signin" ? "Sign in" : "Create account"}</span>
                <span className="showm">{mode === "signin" ? "Continue with email" : "Create account"}</span>
              </Button>
              <span className="text-center text-[13px] text-ink-muted">
                {mode === "signin" ? "New to Space? " : "Already have an account? "}
                <button type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")} style={{ color: "var(--marquee)", fontWeight: 600, background: "none", border: 0, cursor: "pointer", font: "inherit" }}>
                  {mode === "signin" ? "Create a free account" : "Sign in"}
                </button>
              </span>
              <span className="text-center text-[11px] leading-4 text-ink-faint">By continuing you agree to the Terms and Privacy Policy. Space is for viewers 13 and over.</span>
            </motion.form>
          ) : (
            <motion.div
              key="code"
              role="form"
              aria-label="Verify email"
              className="flex w-full max-w-[400px] flex-col gap-4 md:rounded-xl md:border md:border-line md:p-8"
              style={{ background: "rgba(0,0,0,.82)" }}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, ease }}
            >
              <span className="eyebrow">Step 2 of 2 · new account</span>
              <h2 className="m-0 text-[22px] font-bold">Check your email</h2>
              <p className="m-0 text-[14px] leading-[21px] text-ink-muted">
                We sent a 6-digit code to {form.getValues("email")}. Verified email is required before you buy tickets.
              </p>
              <OTPInput
                maxLength={6}
                value={code}
                onChange={setCode}
                onComplete={confirmCode}
                autoFocus
                containerClassName="sp-otp"
                render={({ slots }) => (
                  <>
                    {slots.map((s, i) => (
                      <Slot key={i} {...s} />
                    ))}
                  </>
                )}
              />
              <span className="sp-hint">
                Didn&apos;t get it?{" "}
                {resend > 0 ? (
                  <span style={{ color: "var(--marquee)" }}>Resend in 0:{String(resend).padStart(2, "0")}</span>
                ) : (
                  <button type="button" onClick={() => { setResend(42); toast("New code sent"); }} style={{ color: "var(--marquee)", background: "none", border: 0, cursor: "pointer", font: "inherit", padding: 0 }}>
                    Resend code
                  </button>
                )}
              </span>
              <Button variant="primary" disabled={code.length < 6} loading={busy} onClick={() => confirmCode(code)}>
                Verify and continue
              </Button>
              <button type="button" onClick={() => setStep("form")} className="text-[13px] text-ink-muted" style={{ background: "none", border: 0, cursor: "pointer" }}>
                Use a different email
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <Link href="/" className="sr-only">Back to Space</Link>
    </main>
  );
}

function Slot({ char, isActive, hasFakeCaret }: SlotProps) {
  return (
    <motion.div
      animate={{ scale: char ? [1.08, 1] : 1 }}
      transition={{ duration: 0.18 }}
      style={{ width: 48, height: 56, display: "grid", placeItems: "center", borderRadius: 4, border: `1px solid ${isActive ? "var(--marquee)" : char ? "var(--ink-faint)" : "var(--line-strong)"}`, boxShadow: isActive ? "0 0 0 3px var(--marquee-soft)" : undefined, background: "var(--surface-300)", font: "600 22px var(--font-mono)" }}
    >
      {char}
      {hasFakeCaret && <span className="animate-pulse" style={{ width: 2, height: 24, background: "var(--marquee)" }} />}
    </motion.div>
  );
}
