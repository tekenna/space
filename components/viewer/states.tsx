"use client";

import { Ban, CalendarClock, CircleAlert, CircleCheck, Globe, Hourglass, Lock, MonitorX, RefreshCw, ShieldAlert, Ticket, Users, XCircle } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Modal, Sheet } from "@/components/ui/overlays";
import { useIsMobile } from "@/lib/use-media";

export type StateTone = "bad" | "warn" | "ok" | "idle";

export type AdmissionStateProps = {
  overline?: string;
  tone?: StateTone;
  icon?: React.ReactNode;
  title: React.ReactNode;
  body: React.ReactNode;
  poster?: string;
  primary?: { label: React.ReactNode; onClick?: () => void; loading?: boolean };
  secondary?: { label: React.ReactNode; onClick?: () => void };
  footer?: React.ReactNode;
};

const toneColor: Record<StateTone, string> = { bad: "var(--live)", warn: "#f0c04a", ok: "var(--success)", idle: "var(--ink)" };

export const stateIcons = {
  full: <Users className="sp-icon" style={{ width: 22, height: 22 }} />,
  waitlist: <Hourglass className="sp-icon" style={{ width: 22, height: 22 }} />,
  claim: <Ticket className="sp-icon" style={{ width: 22, height: 22 }} />,
  region: <Globe className="sp-icon" style={{ width: 22, height: 22 }} />,
  invite: <Lock className="sp-icon" style={{ width: 22, height: 22 }} />,
  limit: <CircleAlert className="sp-icon" style={{ width: 22, height: 22 }} />,
  declined: <XCircle className="sp-icon" style={{ width: 22, height: 22 }} />,
  pending: <RefreshCw className="sp-icon animate-spin" style={{ width: 22, height: 22, animationDuration: "2s" }} />,
  late: <CircleAlert className="sp-icon" style={{ width: 22, height: 22 }} />,
  cancelled: <Ban className="sp-icon" style={{ width: 22, height: 22 }} />,
  rescheduled: <CalendarClock className="sp-icon" style={{ width: 22, height: 22 }} />,
  ended: <CircleCheck className="sp-icon" style={{ width: 22, height: 22 }} />,
  removed: <ShieldAlert className="sp-icon" style={{ width: 22, height: 22 }} />,
  device: <MonitorX className="sp-icon" style={{ width: 22, height: 22 }} />,
};

/** The card itself (used inline, in dialogs and in sheets) */
export function AdmissionCard({ overline, tone = "idle", icon, title, body, poster, primary, secondary, footer, bare }: AdmissionStateProps & { bare?: boolean }) {
  return (
    <motion.div className={bare ? undefined : "sp-modal"} style={bare ? undefined : { width: "100%" }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      {overline && !bare && <span className="eyebrow" style={{ padding: "18px 22px 0" }}>{overline}</span>}
      <div style={{ display: "flex", gap: 14, padding: bare ? 0 : "18px 22px 0", alignItems: "flex-start" }}>
        {icon && (
          <motion.span initial={{ scale: 0.6, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 400, damping: 18 }} style={{ width: 44, height: 44, borderRadius: "50%", flex: "none", display: "grid", placeItems: "center", background: "#2a2a2a", color: toneColor[tone] }}>
            {icon}
          </motion.span>
        )}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
          <b style={{ fontSize: 17, lineHeight: "23px" }}>{title}</b>
          <span style={{ fontSize: 14, lineHeight: "21px", color: "var(--ink-muted)" }}>{body}</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {poster && <img src={poster} alt="" style={{ width: 52, height: 78, objectFit: "cover", borderRadius: 4, flex: "none" }} />}
      </div>
      {(primary || secondary) && (
        <div className="sp-modal__foot" style={{ justifyContent: "flex-start", padding: bare ? "20px 0 0" : "20px 22px 22px", flexWrap: "wrap" }}>
          {primary && (
            <Button size="sm" variant="primary" onClick={primary.onClick} loading={primary.loading}>
              {primary.label}
            </Button>
          )}
          {secondary && (
            <Button size="sm" onClick={secondary.onClick}>
              {secondary.label}
            </Button>
          )}
        </div>
      )}
      {footer && <div style={{ padding: bare ? "12px 0 0" : "0 22px 20px" }}>{footer}</div>}
    </motion.div>
  );
}

/** Dialog on desktop, bottom sheet on mobile (per the edge-case board) */
export function AdmissionState({ open, onOpenChange, ...card }: AdmissionStateProps & { open: boolean; onOpenChange: (v: boolean) => void }) {
  const mobile = useIsMobile();
  const label = typeof card.title === "string" ? card.title : "Notice";
  if (mobile)
    return (
      <Sheet open={open} onOpenChange={onOpenChange} title={label}>
        <AdmissionCard {...card} title="" bare />
      </Sheet>
    );
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={label} bare width={460}>
      <AdmissionCard {...card} />
    </Modal>
  );
}
