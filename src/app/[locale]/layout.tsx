import type { Metadata } from "next";
import { Figtree, Overpass, Sora } from "next/font/google";
import { cookies } from "next/headers";
import "../globals.css";
import { Sidebar } from "@/components/Sidebar";
import { FavoritesProvider } from "@/contexts/FavoritesContext";
import { FavoritesPanel } from "@/components/FavoritesPanel";
import { TargetPriceNotifier } from "@/components/TargetPriceNotifier";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { SidebarProvider } from "@/contexts/SidebarContext";
import { SessionProvider } from "@/components/SessionProvider";
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { Toaster } from 'sonner';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { LITERS_COOKIE, parseLiters, parseTheme, THEME_COOKIE } from "@/lib/settings";

// One font per theme. Only the default theme's font is preloaded.
const figtree = Figtree({ subsets: ["latin", "latin-ext"], variable: "--font-figtree" });
const overpass = Overpass({ subsets: ["latin", "latin-ext"], variable: "--font-overpass", preload: false });
const sora = Sora({ subsets: ["latin", "latin-ext"], variable: "--font-sora", preload: false });

export const metadata: Metadata = {
  title: "Günstiger Tanken",
  description: "Find the cheapest gas stations near you.",
};

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;

  // Ensure that the incoming `locale` is valid
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const messages = await getMessages();
  const cookieStore = await cookies();
  const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);

  return (
    <html
      lang={locale}
      data-theme={theme}
      className={`${figtree.variable} ${overpass.variable} ${sora.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh" suppressHydrationWarning>
        <NextIntlClientProvider messages={messages}>
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: "var(--sel)",
                color: "var(--sel-ink)",
                border: 0,
                borderRadius: "var(--r)",
                fontFamily: "inherit",
                fontSize: 15,
              },
              classNames: { description: "!text-sel-ink" },
            }}
          />
          <SessionProvider>
            <SettingsProvider
              initialTheme={theme}
              initialLiters={parseLiters(cookieStore.get(LITERS_COOKIE)?.value)}
            >
              <SidebarProvider>
                <FavoritesProvider>
                  <Sidebar />
                  <FavoritesPanel />
                  <TargetPriceNotifier />
                  <main>{children}</main>
                </FavoritesProvider>
              </SidebarProvider>
            </SettingsProvider>
          </SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
