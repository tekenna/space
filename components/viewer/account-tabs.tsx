"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/account", label: "Upcoming" },
  { href: "/account/orders", label: "Orders & receipts" },
  { href: "/host", label: "Hosting" },
  { href: "/account/plan", label: "Plan & billing" },
  { href: "/account/settings", label: "Settings" },
];

export function AccountTabs() {
  const path = usePathname();
  return (
    <nav className="sp-tabs no-scrollbar overflow-x-auto" aria-label="Account">
      {tabs.map((t) => {
        const on = t.href === "/account" ? path === "/account" : path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={`sp-tab whitespace-nowrap ${on ? "is-active" : ""}`} aria-current={on ? "page" : undefined} style={{ borderColor: "transparent" }}>
            {t.label}
            {on && <motion.span layoutId="account-tab" style={{ position: "absolute", left: 0, right: 0, bottom: -1, height: 2, background: "var(--marquee)" }} />}
          </Link>
        );
      })}
    </nav>
  );
}

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="sp-crumbs" aria-label="Breadcrumb">
      {items.map((i, k) => (
        <span key={i.label} className="contents">
          {k > 0 && <span aria-hidden>›</span>}
          {i.href ? <Link href={i.href}>{i.label}</Link> : <span>{i.label}</span>}
        </span>
      ))}
    </nav>
  );
}
