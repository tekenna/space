"use client";

import clsx from "clsx";
import { Bell, CircleHelp, Clapperboard, Heart, House, LogOut, Radio, Receipt, Search, Settings, Ticket, Users } from "lucide-react";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import { useEffect, useState } from "react";
import { NotificationList } from "@/components/viewer/notifications";
import { Avatar } from "@/components/ui/primitives";
import { Menu } from "@/components/ui/overlays";
import { people } from "@/lib/data";
import { useStore } from "@/lib/store";
import { useNotifications } from "@/lib/api";

const links = [
  { href: "/", label: "Home" },
  { href: "/search", label: "Movies" },
  { href: "/live", label: "Live now" },
  { href: "/schedule", label: "Schedule" },
  { href: "/host", label: "Watch party" },
  { href: "/my-list", label: "My list" },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export function Logo({ size = 22, href = "/" }: { size?: number; href?: string }) {
  return (
    <Link className="sp-logo" href={href} style={{ fontSize: size }} aria-label="Space home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" style={{ width: size + 8, height: size + 8 }} />
      SPACE
    </Link>
  );
}

export function TopNav() {
  const path = usePathname();
  const router = useRouter();
  const overHero = path === "/";
  const { scrollY } = useScroll();
  const [solid, setSolid] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setSolid(v > 40));
  const signedIn = useStore((s) => s.signedIn);
  const signOut = useStore((s) => s.signOut);
  const { data: notes } = useNotifications();
  const read = useStore((s) => s.readNotifications);
  const unread = (notes ?? []).filter((n) => !read.includes(n.id)).length;
  const opaque = !overHero || solid;
  const [bellOpen, setBellOpen] = useState(false);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "/" || (e.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) return;
      e.preventDefault();
      router.push("/search");
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [router]);

  return (
    <>
      <motion.nav
        aria-label="Main"
        className="hidem"
        initial={false}
        animate={{ backgroundColor: opaque ? "rgba(0,0,0,0.92)" : "rgba(0,0,0,0)", borderBottomColor: opaque ? "#1f1f1f" : "rgba(31,31,31,0)" }}
        transition={{ duration: 0.25 }}
        style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 40, display: "flex", alignItems: "center", gap: 32, height: 68, padding: "0 48px", borderBottom: "1px solid", backdropFilter: opaque ? "blur(14px)" : "none", backgroundImage: overHero && !solid ? "linear-gradient(180deg,rgba(0,0,0,.7),rgba(0,0,0,0))" : "none" }}
      >
        <Logo size={20} />
        <div style={{ display: "flex", gap: 24 }}>
          {links.map((l) => {
            const on = isActive(path, l.href);
            return (
              <Link key={l.href} href={l.href} style={{ position: "relative", font: `${on ? 700 : 500} 14px var(--font-sans)`, color: on ? "#fff" : "var(--ink-muted)", textDecoration: "none", padding: "6px 0" }}>
                {l.label}
                {on && <motion.span layoutId="nav-underline" style={{ position: "absolute", left: 0, right: 0, bottom: -4, height: 2, borderRadius: 2, background: "var(--marquee)" }} />}
              </Link>
            );
          })}
        </div>
        <span style={{ flex: 1 }} />
        <Link href="/search" className="sp-search" style={{ textDecoration: "none", minWidth: 250, height: 40, background: overHero && !solid ? "rgba(255,255,255,.08)" : undefined, borderColor: overHero && !solid ? "rgba(255,255,255,.12)" : undefined }}>
          <Search className="sp-icon" aria-hidden />
          Search films and events
          <kbd style={{ marginLeft: "auto", font: "500 11px var(--font-mono)", color: "var(--ink-faint)" }}>/</kbd>
        </Link>
        <Popover.Root open={bellOpen} onOpenChange={setBellOpen}>
          <Popover.Trigger asChild>
            <button type="button" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} style={{ position: "relative" }}>
              <Bell className="sp-icon" style={{ width: 22, height: 22 }} />
              {unread > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ position: "absolute", top: 9, right: 10, width: 8, height: 8, borderRadius: "50%", background: "var(--velvet)" }} />}
            </button>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content align="end" sideOffset={10} style={{ zIndex: 70, width: 440 }} asChild>
              <motion.div initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.18 }} className="overflow-hidden rounded-xl border border-line" style={{ background: "var(--surface-200)", boxShadow: "0 30px 80px rgba(0,0,0,.7)" }}>
                <NotificationList compact onNavigate={() => setBellOpen(false)} />
              </motion.div>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
        {signedIn ? (
          <Menu
            trigger={
              <button type="button" aria-label="Account menu" style={{ background: "none", border: 0, padding: 0, cursor: "pointer", borderRadius: 999 }}>
                <Avatar initials={people.me.initials} tone="a1" />
              </button>
            }
            items={[
              { label: "Account & tickets", icon: <Ticket className="sp-icon" />, href: "/account" },
              { label: "My list & reminders", icon: <Heart className="sp-icon" />, href: "/my-list" },
              { label: "Orders & receipts", icon: <Receipt className="sp-icon" />, href: "/account/orders" },
              { label: "Settings", icon: <Settings className="sp-icon" />, href: "/account/settings" },
              { label: "Help", icon: <CircleHelp className="sp-icon" />, href: "/help" },
              "separator",
              { label: "Sign out", icon: <LogOut className="sp-icon" />, danger: true, onSelect: () => { signOut(); router.push("/sign-in"); } },
            ]}
          />
        ) : (
          <Link href="/sign-in" className="sp-btn sp-btn--primary sp-btn--sm">
            Sign in
          </Link>
        )}
      </motion.nav>
      <MobileHeader opaque={opaque} />
    </>
  );
}

function MobileHeader({ opaque }: { opaque: boolean }) {
  return (
    <header className="showm" style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 40, display: "flex", alignItems: "center", gap: 6, height: 56, padding: "0 8px 0 16px", background: opaque ? "rgba(0,0,0,.9)" : "linear-gradient(180deg,rgba(0,0,0,.75),rgba(0,0,0,0))", backdropFilter: opaque ? "blur(14px)" : undefined, transition: "background .25s" }}>
      <Logo size={19} />
      <span style={{ flex: 1 }} />
      <Link href="/search" className="sp-btn sp-btn--ghost sp-btn--icon" aria-label="Search">
        <Search className="sp-icon" style={{ width: 22, height: 22 }} />
      </Link>
      <Link href="/account" aria-label="Account" style={{ textDecoration: "none" }}>
        <Avatar initials={people.me.initials} tone="a1" />
      </Link>
    </header>
  );
}

const tabs = [
  { href: "/", label: "Home", Icon: House },
  { href: "/live", label: "Live", Icon: Radio },
  { href: "/host", label: "Watch party", Icon: Users },
  { href: "/account", label: "My tickets", Icon: Ticket },
];

export function MobileTabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="showm" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 40, height: 76, paddingBottom: "max(12px, env(safe-area-inset-bottom))", boxSizing: "border-box", display: "flex", justifyContent: "space-around", alignItems: "center", background: "rgba(10,10,10,.94)", borderTop: "1px solid var(--line)", backdropFilter: "blur(16px)" }}>
      {tabs.map(({ href, label, Icon }) => {
        const on = isActive(path, href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 4, font: "600 10px var(--font-sans)", color: on ? "var(--ink)" : "var(--ink-faint)", textDecoration: "none", minWidth: 64, paddingTop: 8 }}>
            {on && <motion.span layoutId="tab-dot" style={{ position: "absolute", top: 0, width: 24, height: 3, borderRadius: 2, background: "var(--marquee)" }} />}
            <Icon className="sp-icon" style={{ width: 22, height: 22 }} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Footer() {
  return (
    <footer style={{ padding: "24px 48px 48px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, fontSize: 13, color: "var(--ink-faint)", borderTop: "1px solid #1f1f1f" }} className={clsx("viewer-footer")}>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <Link href="/help" style={{ color: "var(--ink-faint)" }}>Help centre</Link>
        <Link href="/account/settings" style={{ color: "var(--ink-faint)" }}>Accessibility</Link>
        <Link href="/help" style={{ color: "var(--ink-faint)" }}>Terms</Link>
        <Link href="/help" style={{ color: "var(--ink-faint)" }}>Privacy</Link>
        <a href={process.env.NEXT_PUBLIC_BUSINESS_URL ?? "http://localhost:3002"} style={{ color: "var(--ink-faint)" }}>Space for Business</a>
      </div>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
        <Clapperboard className="sp-icon" style={{ width: 14, height: 14 }} aria-hidden /> Prices in NGN · Lagos · Times in WAT
      </span>
    </footer>
  );
}

/** Static stand-in while the pathname-aware nav streams in */
export function NavFallback() {
  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 40, height: 68, display: "flex", alignItems: "center", padding: "0 48px", background: "rgba(0,0,0,.92)", borderBottom: "1px solid #1f1f1f" }} className="max-md:px-4!">
      <Logo size={20} />
    </div>
  );
}

/** Spacer that pushes content below the fixed nav on non-hero pages */
export function NavSpacer() {
  return <div style={{ height: 68 }} aria-hidden className="nav-spacer" />;
}
