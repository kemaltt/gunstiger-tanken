"use client";

import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { NearbyPrices, useNearbyPrices } from "@/components/NearbyPrices";
import { SearchForm } from "@/components/SearchForm";
import { MapScene, NightScene, RoadScene } from "@/components/StartScenes";
import { Logo, TopNav } from "@/components/TopNav";
import { useSettings } from "@/contexts/SettingsContext";

const FRAME = "relative flex min-h-[calc(100dvh-48px)] flex-col overflow-hidden px-4 sm:px-[5vw]";
const NAV = "relative z-30 flex items-center gap-1 py-4 sm:gap-4";
const TITLE = "font-extrabold leading-none tracking-tight";

export function StartScreen() {
  const t = useTranslations("HomePage");
  const { theme } = useSettings();
  const nearby = useNearbyPrices();

  const form = (
    <Suspense fallback={<div className="h-14" />}>
      <SearchForm variant={theme} />
    </Suspense>
  );

  if (theme === "autobahn") {
    const post = "absolute -bottom-[37vh] top-10 w-[18px] bg-linear-to-r from-[#dfe5ea] to-[#8996a3]";
    return (
      <div className={`${FRAME} bg-linear-to-b from-[#a9d3f2] to-[#e9f4fb] to-70%`}>
        <RoadScene />
        <nav className={`${NAV} text-[#0b2f60]`}>
          <Logo />
          <TopNav accountClassName="bg-[#0b2f60] text-white" />
        </nav>
        <div className="relative mx-auto mt-[5vh] w-full max-w-[980px]">
          <div aria-hidden="true" className={`${post} left-[9%]`} />
          <div aria-hidden="true" className={`${post} right-[9%]`} />
          <div className="relative rounded-[22px] bg-[#0b4ea2] p-2 text-white shadow-[0_14px_0_-4px_rgb(16_35_60/0.22)]">
            <div className="rounded-[15px] border-4 border-white p-[clamp(20px,4vw,44px)]">
              <h1 className={`text-[clamp(36px,5.4vw,72px)] ${TITLE}`}>{t("title")}</h1>
              <p className="mb-7 mt-3 text-[clamp(18px,2vw,24px)] font-semibold">{t("subtitle")}</p>
              {form}
              {nearby && <NearbyPrices nearby={nearby} tileClassName="rounded-lg bg-white text-[#10233c]" />}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (theme === "nacht") {
    return (
      <div className={`${FRAME} bg-[linear-gradient(#06222a,#15555b_62%,#e79c84_98%,#0a2a30_98%)] pb-[max(340px,38vw)] text-white min-[1400px]:pb-[340px]`}>
        <NightScene prices={nearby?.prices} />
        <nav className={NAV}>
          <Logo />
          <TopNav accountClassName="bg-login text-login-ink" />
        </nav>
        <div className="relative max-w-[500px] pt-[6vh]">
          <h1 className={`text-[clamp(38px,4.6vw,64px)] ${TITLE}`}>{t("title")}</h1>
          <p className="mb-6 mt-4 text-lg">{t("subtitle")}</p>
          {form}
          {nearby && <NearbyPrices nearby={nearby} tileClassName="rounded-[18px] bg-[#143f46]" />}
        </div>
      </div>
    );
  }

  return (
    <div className={`${FRAME} bg-land pb-20 text-[#1b1a1f]`}>
      <MapScene />
      <nav className={NAV}>
        <Logo />
        <TopNav accountClassName="bg-[#1b1a1f] text-white" />
      </nav>
      <div className="relative mx-auto mt-[13vh] w-full max-w-[720px] rounded-[28px] bg-white p-[clamp(24px,4vw,48px)] shadow-[0_18px_60px_rgb(27_26_31/0.22)]">
        <h1 className={`text-[clamp(36px,5vw,64px)] ${TITLE}`}>{t("title")}</h1>
        <p className="mb-6 mt-3.5 text-[19px] text-[#57535f]">{t("subtitle")}</p>
        {form}
        {nearby && <NearbyPrices nearby={nearby} tileClassName="rounded-[14px] bg-[#eeecf1]" />}
      </div>
    </div>
  );
}
