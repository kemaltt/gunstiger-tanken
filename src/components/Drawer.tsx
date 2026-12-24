"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

interface DrawerProps {
  title: string;
  side: "left" | "right";
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

/** A panel that slides in over the page. */
export function Drawer({ title, side, open, onClose, children }: DrawerProps) {
  const t = useTranslations("StationInfo");
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    closeButton.current?.focus({ preventScroll: true });
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/50" onClick={onClose} />}
      {/* The frame clips the closed panel, which would otherwise widen the page. */}
      <div className={`fixed inset-0 z-50 overflow-hidden ${open ? "pointer-events-none" : "invisible delay-300"} transition-[visibility]`}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          inert={!open}
          className={`pointer-events-auto absolute inset-y-0 w-full max-w-[420px] overflow-y-auto bg-panel p-6 shadow-2xl transition-transform duration-300 ease-out motion-reduce:transition-none ${
            side === "left" ? "left-0" : "right-0"
          } ${open ? "translate-x-0" : side === "left" ? "-translate-x-full" : "translate-x-full"}`}
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-[28px] font-extrabold leading-tight tracking-tight">{title}</h2>
            <button
              ref={closeButton}
              type="button"
              onClick={onClose}
              aria-label={t("close")}
              className="-mr-2.5 flex h-11 w-11 items-center justify-center"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </>
  );
}
