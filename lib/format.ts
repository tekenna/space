const TZ = "Africa/Lagos";

const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true });
const dayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" });
const dayNumFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric" });
const weekdayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short" });
const dateKeyFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });

/** "9:30 PM" in WAT */
export function fmtTime(ms: number | string) {
  return timeFmt.format(new Date(ms)).replace("am", "AM").replace("pm", "PM").replace(" ", " ");
}
/** "Sat 28 Nov" */
export function fmtDay(ms: number | string) {
  return dayFmt.format(new Date(ms)).replace(",", "");
}
export function fmtDayNum(ms: number | string) {
  return dayNumFmt.format(new Date(ms));
}
export function fmtWeekday(ms: number | string) {
  return weekdayFmt.format(new Date(ms));
}
/** "2026-11-28" (WAT calendar day) */
export function dayKey(ms: number | string) {
  return dateKeyFmt.format(new Date(ms));
}

/** Integer minor units → "₦2,500" */
export function naira(kobo: number) {
  return "₦" + Math.round(kobo / 100).toLocaleString("en-NG");
}

/** 153 → "2h 33m" */
export function runtime(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

/** ms → "01:12:48" */
export function timecode(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
}

/** ms → "1h 51m" / "33m" */
export function duration(ms: number) {
  return runtime(Math.max(0, Math.round(ms / 60000)));
}

export function relativeDay(ms: number, now: number) {
  const a = dayKey(ms);
  const b = dayKey(now);
  if (a === b) return "Tonight";
  if (dayKey(now + 86400000) === a) return "Tomorrow";
  return fmtDay(ms);
}
