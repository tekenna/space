"use client";

import { useSyncExternalStore } from "react";

/**
 * Demo clock. The designs are pinned to Saturday 28 Nov 2026, 9:15:28 PM WAT
 * (Charade's lobby is open with 14:32 to go, Metropolis is 42 minutes in).
 * The server and the first client render use the anchor, so markup is
 * deterministic under Cache Components; after hydration the clock ticks in
 * real time from the anchor. Replace `serverNow` with the API's server time
 * (and a measured offset) once the NestJS session endpoints exist.
 */
export const CLOCK_ANCHOR = Date.UTC(2026, 10, 28, 20, 15, 28);

let mountedAt: number | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let current = CLOCK_ANCHOR;

function tick() {
  if (mountedAt === null) return;
  current = CLOCK_ANCHOR + (performance.now() - mountedAt);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  if (mountedAt === null) mountedAt = performance.now();
  listeners.add(listener);
  if (!timer) timer = setInterval(tick, 1000);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/** Current demo time in ms, re-rendering once a second. */
export function useNow() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => CLOCK_ANCHOR,
  );
}

export function nowSnapshot() {
  return current;
}
