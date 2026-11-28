"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Local camera + microphone for private rooms. In production the tracks are
 * published to a LiveKit room with per-room grants (PRD §7); here they stay
 * local so the tiles, mute state and speaking meter are real.
 */
export function useLocalMedia() {
  const [mic, setMic] = useState(false);
  const [cam, setCam] = useState(false);
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const raf = useRef(0);
  const ctx = useRef<AudioContext | null>(null);

  useEffect(() => {
    let cancelled = false;
    let s: MediaStream | null = null;
    if (!mic && !cam) return;
    navigator.mediaDevices
      ?.getUserMedia({ audio: mic, video: cam ? { width: 320, height: 240 } : false })
      .then((ms) => {
        if (cancelled) return ms.getTracks().forEach((t) => t.stop());
        s = ms;
        setStream(ms);
        setError(null);
        if (mic) {
          ctx.current ??= new AudioContext();
          const src = ctx.current.createMediaStreamSource(ms);
          const an = ctx.current.createAnalyser();
          an.fftSize = 256;
          src.connect(an);
          const buf = new Uint8Array(an.frequencyBinCount);
          const tick = () => {
            an.getByteFrequencyData(buf);
            setLevel(buf.reduce((a, b) => a + b, 0) / buf.length / 128);
            raf.current = requestAnimationFrame(tick);
          };
          tick();
        }
      })
      .catch(() => {
        if (cancelled) return;
        setError("We couldn't reach your camera or microphone. Check your browser permissions.");
        setMic(false);
        setCam(false);
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf.current);
      setLevel(0);
      s?.getTracks().forEach((t) => t.stop());
    };
  }, [mic, cam]);

  return { mic, cam, setMic, setCam, level: mic ? level : 0, stream: mic || cam ? stream : null, error };
}
