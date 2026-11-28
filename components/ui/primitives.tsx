"use client";

import clsx from "clsx";
import { AnimatePresence, motion, useInView } from "motion/react";
import { Switch, Tabs as RTabs, ToggleGroup, Tooltip as RTooltip } from "radix-ui";
import { useRef } from "react";

export type BadgeTone = "live" | "premium" | "members" | "free" | "private" | "soldout" | "onart" | "leaving" | "default";

export function Badge({ tone = "default", children, className, style }: { tone?: BadgeTone; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={clsx("sp-badge", tone !== "default" && `sp-badge--${tone}`, className)} style={style}>
      {children}
    </span>
  );
}

export function Rating({ children }: { children: React.ReactNode }) {
  return <span className="sp-rating">{children}</span>;
}

export function Status({ tone, children }: { tone: "ok" | "warn" | "bad" | "idle"; children: React.ReactNode }) {
  return <span className={`sp-status sp-status--${tone}`}>{children}</span>;
}

export function Avatar({ initials, tone = "a1", size, className, style }: { initials: string; tone?: string; size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={clsx("sp-avatar", tone, className)} style={size ? { width: size, height: size, fontSize: Math.round(size / 3), ...style } : style}>
      {initials}
    </span>
  );
}

export function Avatars({ people, more }: { people: { initials: string; tone: string }[]; more?: number }) {
  return (
    <div className="sp-avatars">
      {people.map((p, i) => (
        <motion.span key={p.initials + i} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.05 }} className={`sp-avatar ${p.tone}`}>
          {p.initials}
        </motion.span>
      ))}
      {more ? <span className="sp-avatar sp-avatar__more">+{more}</span> : null}
    </div>
  );
}

export function Chip({ active, children, onClick, count, className }: { active?: boolean; children: React.ReactNode; onClick?: () => void; count?: number; className?: string }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.95 }} aria-pressed={active} onClick={onClick} className={clsx("sp-chip", active && "is-active", className)}>
      {children}
      {count != null && <span className="sp-count">{count}</span>}
    </motion.button>
  );
}

/** Animated seat-capacity meter */
export function SeatMeter({ taken, capacity, style }: { taken: number; capacity: number; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  const pct = Math.min(100, Math.round((taken / capacity) * 100));
  const left = capacity - taken;
  return (
    <div className="sp-seats" style={style} ref={ref}>
      <div className="sp-seats__label">
        <span>
          <b>{taken}</b> of {capacity} seats taken
        </span>
        <span>{left > 0 ? `${left} left` : "Sold out"}</span>
      </div>
      <div className="sp-seats__bar">
        <motion.div className={clsx("sp-seats__fill", left / capacity < 0.1 && "is-low")} initial={{ width: 0 }} animate={{ width: inView ? `${pct}%` : 0 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }} />
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return <Switch.Root className="sp-toggle" checked={checked} onCheckedChange={onChange} aria-label={label} disabled={disabled} />;
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: React.ReactNode }[]; label: string }) {
  return (
    <ToggleGroup.Root type="single" className="sp-seg" value={value} onValueChange={(v) => v && onChange(v as T)} aria-label={label}>
      {options.map((o) => (
        <ToggleGroup.Item key={o.value} value={o.value} style={{ position: "relative" }}>
          {value === o.value && <motion.span layoutId={`seg-${label}`} style={{ position: "absolute", inset: 0, borderRadius: 3, background: "var(--surface-400)", boxShadow: "0 1px 2px rgba(0,0,0,.4)" }} />}
          <span style={{ position: "relative", color: value === o.value ? "var(--ink)" : undefined }}>{o.label}</span>
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}

/** Radix tabs with an animated marquee underline */
export function Tabs({ value, onChange, tabs, label, className, style }: { value: string; onChange: (v: string) => void; tabs: { value: string; label: React.ReactNode }[]; label: string; className?: string; style?: React.CSSProperties }) {
  return (
    <RTabs.Root value={value} onValueChange={onChange}>
      <RTabs.List className={clsx("sp-tabs", className)} aria-label={label} style={style}>
        {tabs.map((t) => (
          <RTabs.Trigger key={t.value} value={t.value} className={clsx("sp-tab", value === t.value && "is-active")}>
            {t.label}
            {value === t.value && <motion.span layoutId={`tab-${label}`} style={{ position: "absolute", left: 0, right: 0, bottom: -1, height: 2, background: "var(--marquee)" }} />}
          </RTabs.Trigger>
        ))}
      </RTabs.List>
    </RTabs.Root>
  );
}

export function Tip({ content, children, side = "top" }: { content: React.ReactNode; children: React.ReactNode; side?: "top" | "bottom" | "left" | "right" }) {
  return (
    <RTooltip.Root>
      <RTooltip.Trigger asChild>{children}</RTooltip.Trigger>
      <RTooltip.Portal>
        <RTooltip.Content side={side} sideOffset={8} className="sp-tooltip" style={{ zIndex: 80 }} asChild>
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
            {content}
          </motion.div>
        </RTooltip.Content>
      </RTooltip.Portal>
    </RTooltip.Root>
  );
}

/** Fade/slide in when scrolled into view */
export function Reveal({ children, delay = 0, y = 16, className, style, as = "div" }: { children: React.ReactNode; delay?: number; y?: number; className?: string; style?: React.CSSProperties; as?: "div" | "section" | "li" }) {
  const C = motion[as];
  return (
    <C className={className} style={style} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.5, delay, ease: [0.2, 0.8, 0.2, 1] }}>
      {children}
    </C>
  );
}

/** Rolling digit for countdowns and live counters */
export function RollingNumber({ value, className, style }: { value: string; className?: string; style?: React.CSSProperties }) {
  return (
    <span className={className} style={{ display: "inline-flex", overflow: "hidden", ...style }}>
      {value.split("").map((ch, i) => (
        <span key={i} style={{ position: "relative", display: "inline-block" }}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={ch} style={{ display: "inline-block" }} initial={{ y: "-60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "60%", opacity: 0 }} transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }}>
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export function Countdown({ ms, size = 56, hours = false }: { ms: number; size?: number; hours?: boolean }) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const units = hours || h > 0 ? [[h, "hr"], [m, "min"]] : [[m, "min"], [s, "sec"]];
  return (
    <div className="sp-countdown" role="timer" aria-live="off" aria-label={`${h ? h + " hours " : ""}${m} minutes ${hours ? "" : s + " seconds"}`}>
      {units.map(([n, cap], i) => (
        <div key={cap as string} style={{ display: "contents" }}>
          {i > 0 && <span className="sp-countdown__sep" style={{ fontSize: size * 0.85, paddingBottom: size * 0.36 }}>:</span>}
          <div className="sp-countdown__unit">
            <RollingNumber className="sp-countdown__num" style={{ fontSize: size }} value={String(n).padStart(2, "0")} />
            <span className="sp-countdown__cap">{cap}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Field({ label, hint, error, children, style, className }: { label: React.ReactNode; hint?: React.ReactNode; error?: string; children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return (
    <label className={clsx("sp-field", className)} style={{ minWidth: 0, ...style }}>
      <span className="sp-label">{label}</span>
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.span key="e" className="sp-hint is-error" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {error}
          </motion.span>
        ) : hint ? (
          <motion.span key="h" className="sp-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {hint}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </label>
  );
}

export function Kv({ k, v, mono }: { k: string; v: React.ReactNode; mono?: boolean }) {
  return (
    <div className="sp-kv">
      <dt>{k}</dt>
      <dd className={mono ? "sp-mono" : undefined} style={mono ? { fontSize: 13 } : undefined}>
        {v}
      </dd>
    </div>
  );
}

export function Panel({ children, className, style, title }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; title?: string }) {
  return (
    <div className={clsx("panel", className)} style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, ...style }}>
      {title && <span className="eyebrow">{title}</span>}
      {children}
    </div>
  );
}

export function Empty({ icon, title, children, action }: { icon: React.ReactNode; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <motion.div className="sp-empty" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
      <div className="sp-empty__icon">{icon}</div>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </motion.div>
  );
}
