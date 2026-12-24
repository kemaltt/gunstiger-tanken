import { useTranslations } from "next-intl";

/** The TankerKoenig licence (CC BY 4.0) requires this attribution. Every page shows it. */
export function Footer({ className = "" }: { className?: string }) {
  const t = useTranslations("Footer");
  const link = "underline underline-offset-2 hover:text-ink";
  return (
    <footer className={`text-[13px] text-sub ${className}`}>
      {t("prices")}{" "}
      <a className={link} href="https://www.tankerkoenig.de" target="_blank" rel="noopener noreferrer">Tankerkönig</a>
      {" / MTS-K ("}
      <a className={link} href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>
      {") · "}
      {t("geodata")}{" "}
      <a className={link} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a>
    </footer>
  );
}
