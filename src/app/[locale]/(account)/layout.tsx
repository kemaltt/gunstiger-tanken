import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-soft">
      <SiteHeader />
      {children}
      <Footer className="px-4 py-4 text-center" />
    </div>
  );
}
