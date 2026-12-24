"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Map } from "lucide-react";
import { useTranslations } from "next-intl";

export function NavigationDropdown({ lat, lng }: { lat: number; lng: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const t = useTranslations("StationDetail");

  useEffect(() => {
    if (!isOpen) return;
    const handlePointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [isOpen]);

  const targets = [
    ["Google Maps", `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`],
    ["Apple Maps", `https://maps.apple.com/?daddr=${lat},${lng}`],
  ];

  return (
    <div className="relative flex-1 sm:flex-none" ref={ref}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="btn-primary w-full whitespace-nowrap"
      >
        {t("startRoute")}
        <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute bottom-full right-0 z-10 mb-2 min-w-full overflow-hidden rounded-ui border bg-panel text-ink shadow-lg">
          {targets.map(([name, href]) => (
            <a
              key={name}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="flex min-h-12 items-center gap-3 whitespace-nowrap px-4 font-semibold hover:bg-soft"
            >
              <Map className="h-4 w-4" />
              {name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
