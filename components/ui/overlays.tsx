"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Dialog, DropdownMenu } from "radix-ui";
import { useRouter } from "next/navigation";
import { Drawer } from "vaul";

type ModalProps = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  width?: number;
  bare?: boolean; // render children only, no sp-modal chrome
  label?: string;
};

/** Radix Dialog with a scale/fade entrance and blurred scrim */
export function Modal({ open, onOpenChange, title, description, children, footer, width = 480, bare, label }: ModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="sp-scrim"
                style={{ position: "fixed", inset: 0, zIndex: 60, backdropFilter: "blur(6px)" }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={description ? undefined : undefined}>
              <motion.div
                className={clsx(!bare && "sp-modal")}
                style={{ position: "fixed", left: "50%", top: "50%", zIndex: 61, width, maxWidth: "calc(100vw - 32px)", maxHeight: "calc(100vh - 32px)", overflow: "auto", x: "-50%", y: "-50%" }}
                initial={{ opacity: 0, scale: 0.94, y: "-46%" }}
                animate={{ opacity: 1, scale: 1, y: "-50%" }}
                exit={{ opacity: 0, scale: 0.96, y: "-48%" }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              >
                {bare ? (
                  <>
                    <Dialog.Title className="sr-only">{label ?? title}</Dialog.Title>
                    {description && <Dialog.Description className="sr-only">{description}</Dialog.Description>}
                    {children}
                  </>
                ) : (
                  <>
                    <div className="sp-modal__head">
                      <Dialog.Title className="sp-modal__title">{title}</Dialog.Title>
                      <Dialog.Close className="sp-btn sp-btn--ghost sp-btn--icon sp-btn--sm" aria-label="Close" style={{ width: 36, height: 36, marginTop: -6, marginRight: -10 }}>
                        <X className="sp-icon" />
                      </Dialog.Close>
                    </div>
                    <div className="sp-modal__body">
                      {description && <Dialog.Description style={{ margin: 0 }}>{description}</Dialog.Description>}
                      {children}
                    </div>
                    {footer && <div className="sp-modal__foot">{footer}</div>}
                  </>
                )}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}

export const ModalClose = Dialog.Close;

/** Mobile bottom sheet (vaul), styled as sp-sheet */
export function Sheet({ open, onOpenChange, title, children }: { open: boolean; onOpenChange: (v: boolean) => void; title: string; children: React.ReactNode }) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="sp-scrim" style={{ position: "fixed", inset: 0, zIndex: 60 }} />
        <Drawer.Content className="sp-sheet" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 61, width: "auto", maxWidth: 520, margin: "0 auto", outline: "none" }}>
          <Drawer.Title style={{ margin: "0 0 14px", font: "700 19px var(--font-display)" }}>{title}</Drawer.Title>
          <Drawer.Description className="sr-only">{title}</Drawer.Description>
          {children}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export type MenuItem =
  | { label: React.ReactNode; icon?: React.ReactNode; onSelect?: () => void; danger?: boolean; kbd?: string; href?: string }
  | "separator";

export function Menu({ trigger, items, align = "end" }: { trigger: React.ReactNode; items: MenuItem[]; align?: "start" | "end" | "center" }) {
  const router = useRouter();
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align={align} sideOffset={8} className="sp-menu" style={{ zIndex: 70 }} asChild>
          <motion.div initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.16 }}>
            {items.map((it, i) =>
              it === "separator" ? (
                <DropdownMenu.Separator key={i} asChild>
                  <hr />
                </DropdownMenu.Separator>
              ) : (
                <DropdownMenu.Item
                  key={i}
                  className={it.danger ? "is-danger" : undefined}
                  style={it.danger ? { color: "var(--live)" } : undefined}
                  onSelect={() => {
                    it.onSelect?.();
                    if (it.href) router.push(it.href);
                  }}
                >
                  {it.icon}
                  {it.label}
                  {it.kbd && <kbd>{it.kbd}</kbd>}
                </DropdownMenu.Item>
              ),
            )}
          </motion.div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
