"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, Star, User } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslations } from "next-intl";
import { SettingsPanel } from "@/components/SettingsPanel";
import { useFavorites } from "@/contexts/FavoritesContext";
import { useSidebar } from "@/contexts/SidebarContext";
import { Link } from "@/i18n/routing";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`flex min-h-11 items-center gap-2.5 whitespace-nowrap text-lg font-extrabold sm:text-xl ${className}`}
    >
      <Image src="/logo.png" alt="" width={34} height={34} priority />
      Günstiger Tanken
    </Link>
  );
}

/** Favorites, settings and account. Shows only icons on phones. */
export function TopNav({ accountClassName }: { accountClassName: string }) {
  const t = useTranslations("HomePage");
  const tSettings = useTranslations("Settings");
  const tAccount = useTranslations("Sidebar");
  const { data: session } = useSession();
  const { openFavorites } = useFavorites();
  const { openSidebar } = useSidebar();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const handlePointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setSettingsOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSettingsOpen(false);
      settingsButton.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [settingsOpen]);

  const account = session?.user ? tAccount("title") : t("login");
  const item = "flex h-11 min-w-11 items-center justify-center gap-2 sm:px-2";

  return (
    <div ref={ref} className="relative ml-auto flex items-center font-bold sm:gap-2">
      <button type="button" onClick={openFavorites} aria-label={t("favorites")} className={item}>
        <Star className="h-6 w-6" />
        <span className="hidden md:inline">{t("favorites")}</span>
      </button>
      <button
        ref={settingsButton}
        type="button"
        aria-expanded={settingsOpen}
        aria-label={tSettings("title")}
        onClick={() => setSettingsOpen(!settingsOpen)}
        className={item}
      >
        <SlidersHorizontal className="h-6 w-6" />
        <span className="hidden md:inline">{tSettings("title")}</span>
      </button>
      <button
        type="button"
        onClick={openSidebar}
        aria-label={account}
        className={`ml-1 flex h-11 min-w-11 items-center justify-center rounded-ui md:px-4 ${accountClassName}`}
      >
        <User className="h-6 w-6 md:hidden" />
        <span className="hidden md:inline">{account}</span>
      </button>
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
