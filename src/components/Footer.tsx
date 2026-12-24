import { useTranslations } from "next-intl";

/** The TankerKoenig licence (CC BY 4.0) requires this attribution. */
export function Footer() {
  const t = useTranslations('Footer');
  const link = "underline hover:text-[#0078BE]";
  return (
    <footer className="relative bg-white/90 px-4 py-3 text-center text-xs text-gray-600">
      {t('prices')}{" "}
      <a className={link} href="https://www.tankerkoenig.de" target="_blank" rel="noopener noreferrer">Tankerkönig</a>
      {" / MTS-K ("}
      <a className={link} href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
      {") · "}
      {t('geodata')}{" "}
      <a className={link} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>
    </footer>
  );
}
