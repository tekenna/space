"use client";

import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { ScreeningDetail } from "@/components/viewer/screening-detail";
import { films, screeningById } from "@/lib/data";

/** More info opened from a card: a dialog over the page you came from. */
export function ScreeningModal({ id }: { id: string }) {
  const router = useRouter();
  const path = usePathname();
  const open = path === `/screenings/${id}`;
  const sc = screeningById(id);
  if (!sc) return null;
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && router.back()}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-[55]" style={{ background: "rgba(0,0,0,.72)", backdropFilter: "blur(4px)" }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-0 z-[56] overflow-y-auto overscroll-contain px-0 py-0 md:px-6 md:py-9"
                initial={{ opacity: 0, y: 40, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 30, scale: 0.98 }}
                transition={{ type: "spring", stiffness: 300, damping: 32 }}
                onClick={(e) => e.target === e.currentTarget && router.back()}
              >
                <Dialog.Title className="sr-only">{films[sc.filmId].title}</Dialog.Title>
                <div className="mx-auto w-full max-w-[900px]">
                  <ScreeningDetail sc={sc} onClose={() => router.back()} />
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
