import { useLocale } from "next-intl";
import { formatPrice } from "@/lib/format";
import type { Fuel } from "@/lib/search";

/** Backgrounds of the start screens, one per theme. */

export function MapScene() {
  return (
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true" viewBox="0 0 1000 820" preserveAspectRatio="xMidYMid slice">
      <path d="M0 0h260l-40 150L90 210 0 180z" fill="var(--park)" />
      <path d="M610 560l190-40 90 110-70 130-190 10z" fill="var(--park)" />
      <path d="M430 90l90-20 40 80-70 50-70-30z" fill="var(--park)" />
      <path d="M-20 700C140 640 220 720 360 640S500 440 640 400s220 40 400-90" fill="none" stroke="var(--water)" strokeWidth="46" />
      <g fill="none" stroke="var(--road)" strokeWidth="9"><path d="M120 0l70 820M300 0l-20 820M470 0l40 820M690 0l-50 820M860 0l40 820M0 120l1000-50M0 300l1000 40M0 450l1000-60M0 590l1000 60M0 760l1000-40" /></g>
      <g fill="none" stroke="var(--road)" strokeWidth="20" strokeLinecap="round"><path d="M-20 240C240 220 420 300 560 390s260 180 460 210M560 390C600 240 640 120 760-20M560 390C480 520 420 660 400 840" /></g>
      <g fill="none" stroke="var(--main)" strokeWidth="13" strokeLinecap="round"><path d="M-20 240C240 220 420 300 560 390s260 180 460 210M560 390C600 240 640 120 760-20" /></g>
      </svg>
  );
}

export function RoadScene() {
  return (
      <svg className="absolute inset-x-0 bottom-0 h-[max(420px,58vh)] w-full" aria-hidden="true" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice">
      <path d="M0 210C180 150 330 170 520 205S900 130 1100 165s240 20 340-5V420H0z" fill="#a5c9c4" />
      <path d="M0 262c220-60 420-20 640 0s420-70 800-20v178H0z" fill="#6fa58f" />
      <path d="M0 320c300-40 520-24 720-22s480-22 720 14v108H0z" fill="#4a8571" />
      <path d="M676 296h88L1130 420H310z" fill="#4b5563" />
      <path d="M676 296h6L352 420h-42zM758 296h6l366 124h-42z" fill="#ffffff" />
      <path d="M718 300h4l3 14h-10zM713 324h14l4 24h-22zM706 362h28l8 58h-44z" fill="#ffffff" />
      </svg>
  );
}

/** Without prices the board stays empty: invented ones could be mistaken for real ones. */
export function NightScene({ prices }: { prices?: Record<Fuel, number | null> }) {
  const locale = useLocale();
  const board = (fuel: Fuel) => {
    const price = prices?.[fuel];
    if (!price) return "–,––⁹";
    const text = formatPrice(price, locale);
    return text.slice(0, -1) + "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(text.slice(-1))];
  };

  return (
      <svg className="absolute bottom-0 left-0 h-[max(390px,40vw)] w-full min-[1400px]:h-[min(100%,800px)] min-[1400px]:min-h-[560px]" aria-hidden="true" viewBox="0 0 1440 800" preserveAspectRatio="xMaxYMax slice">
      <defs>
      <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9cc" stopOpacity="0.75" /><stop offset="1" stopColor="#ffe9cc" stopOpacity="0" /></linearGradient>
      <linearGradient id="asphalt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b4248" /><stop offset="1" stopColor="#0a2a30" /></linearGradient>
      </defs>
      <g fill="#d9efe9"><circle cx="720" cy="90" r="2" /><circle cx="880" cy="170" r="2.500" /><circle cx="1040" cy="110" r="2" /><circle cx="960" cy="240" r="1.500" /></g>
      <path d="M0 590c120-50 210-34 330-14s230-52 380-30 260-44 420-16 210-20 310-6v120H0z" fill="#2b6a6c" />
      <path d="M0 640c80-40 130-44 190-22s120-40 200-14 160-22 240 4 200-30 330-6 300-18 480 6v80H0z" fill="#103f46" />
      <path d="M0 660h1440v140H0z" fill="url(#asphalt)" />
      <path d="M930 470h400v192H930z" fill="#0d353c" />
      <path d="M930 470h400v26H930z" fill="#ff6a55" />
      <path d="M948 512h110v118H948zM1070 512h110v118h-110zM1250 512h64v118h-64z" fill="#ffd9a6" />
      <path d="M1192 512h46v150h-46z" fill="#fff0d6" />
      <path d="M948 582h232v10H948zM948 548h232v7H948z" fill="#d99b6c" />
      <path d="M800 408h590l50 330H730z" fill="url(#cone)" />
      <path d="M888 402h20v264h-20zM1282 402h20v264h-20z" fill="#d4e2de" />
      <path d="M901 402h7v264h-7zM1295 402h7v264h-7z" fill="#7fa09f" />
      <path d="M770 340h650v52H770z" fill="#ff6a55" />
      <path d="M770 340h650v9H770z" fill="#ff9a86" />
      <path d="M770 378h650v14H770z" fill="#cf4838" />
      <path d="M786 392h618l-26 18H812z" fill="#fff4e2" />
      <g><path d="M858 660h90v14h-90zM1246 660h90v14h-90z" fill="#5f8583" /><path d="M872 550a10 10 0 0 1 10-10h42a10 10 0 0 1 10 10v110h-62zM1260 550a10 10 0 0 1 10-10h42a10 10 0 0 1 10 10v110h-62z" fill="#f3f7f4" /><path d="M920 540h4a10 10 0 0 1 10 10v110h-14zM1308 540h4a10 10 0 0 1 10 10v110h-14z" fill="#b5c9c5" /><path d="M880 554h34v24h-34zM1268 554h34v24h-34z" fill="#0a2a30" /><path d="M872 592h62v14h-62zM1260 592h62v14h-62z" fill="#ff6a55" /><path d="M934 566c22 0 22 20 20 44s-8 36-20 34M1260 566c-22 0-22 20-20 44s8 36 20 34" fill="none" stroke="#0a2a30" strokeWidth="5" /></g>
      <ellipse cx="1096" cy="716" rx="176" ry="13" fill="#061b20" opacity="0.65" />
      <path d="M936 696c-8-34 2-50 40-56l38-6c30-34 56-46 104-46 50 0 78 14 104 48 30 4 42 16 40 58l-6 10H942z" fill="#e9f1ee" />
      <path d="M936 696c-2-12-2-20 0-28h326c0 8 0 16-2 26l-4 10H942z" fill="#a9c2be" />
      <path d="M1036 634c22-24 42-32 72-33v33zM1120 601c40 0 62 8 84 34h-84z" fill="#14474e" />
      <path d="M938 660h22v12h-24z" fill="#ff6a55" /><path d="M1238 656h24l1 14h-25z" fill="#fff0c4" />
      <g><circle cx="1006" cy="700" r="28" fill="#071d22" /><circle cx="1006" cy="700" r="13" fill="#9fb8b5" /><circle cx="1196" cy="700" r="28" fill="#071d22" /><circle cx="1196" cy="700" r="13" fill="#9fb8b5" /></g>
      <path d="M642 560h12v110h-12zM718 560h12v110h-12z" fill="#7fa09f" />
      <rect x="622" y="282" width="128" height="290" rx="12" fill="#f7faf7" />
      <path d="M738 282h0a12 12 0 0 1 12 12v266a12 12 0 0 1-12 12z" fill="#b5c9c5" />
      <path d="M622 294a12 12 0 0 1 12-12h104v52H622z" fill="#ff6a55" />
      <g textAnchor="middle"><text x="680" y="314" fontSize="15" fontWeight="700" fill="#06222a">Tanken</text>
      <g fill="#24484d" fontSize="13" fontWeight="600"><text x="680" y="356">Diesel</text><text x="680" y="430">Super E5</text><text x="680" y="504">Super E10</text></g>
      <g fill="#06222a" fontSize="30" fontWeight="800"><text x="680" y="388">{board("diesel")}</text><text x="680" y="462">{board("e5")}</text><text x="680" y="536">{board("e10")}</text></g></g>
      </svg>
  );
}
