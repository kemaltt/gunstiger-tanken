import { Suspense } from "react";
import { SearchForm } from "@/components/SearchForm";
import { Logo, TopNav } from "@/components/TopNav";

export function SiteHeader({ search = false }: { search?: boolean }) {
  return (
    <header className="relative z-30 flex shrink-0 flex-wrap items-center gap-x-1 gap-y-2.5 border-b bg-head px-4 py-3 text-head-ink sm:gap-x-6 sm:px-6">
      <Logo className="text-logo" />
      {search && (
        <div className="order-last w-full lg:order-none lg:w-auto lg:max-w-[600px] lg:flex-1">
          <Suspense fallback={<div className="h-[52px]" />}>
            <SearchForm variant="header" />
          </Suspense>
        </div>
      )}
      <TopNav accountClassName="bg-login text-login-ink" />
    </header>
  );
}
