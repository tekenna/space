"use client";

import { motion } from "motion/react";
import { notFound, useRouter } from "next/navigation";
import { ScreeningDetail } from "@/components/viewer/screening-detail";
import { films, screeningById } from "@/lib/data";

export function ScreeningPage({ id }: { id: string }) {
  const router = useRouter();
  const sc = screeningById(id);
  if (!sc) notFound();
  const film = films[sc.filmId];
  return (
    <main className="relative min-h-screen pb-16 pt-[56px] md:pt-[68px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={film.still ?? film.poster} alt="" className="fixed inset-0 h-full w-full object-cover opacity-50" style={{ filter: "blur(2px)" }} />
      <div className="fixed inset-0" style={{ background: "rgba(0,0,0,.72)" }} />
      <motion.div className="relative mx-auto mt-0 w-full max-w-[900px] md:mt-9" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
        <ScreeningDetail sc={sc} onClose={() => (window.history.length > 1 ? router.back() : router.push("/"))} />
      </motion.div>
    </main>
  );
}
