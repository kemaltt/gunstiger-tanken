"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useRouter } from "@/i18n/routing";
import { registerUser } from "@/actions/register";
import { useSidebar } from "@/contexts/SidebarContext";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation";

export default function RegisterPage() {
  const router = useRouter();
  const { openSidebar } = useSidebar();
  const t = useTranslations('Register');
  const tErrors = useTranslations('Errors');
  const [loading, setLoading] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);

  const goToLogin = () => {
    router.push("/");
    setTimeout(() => openSidebar(), 100);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    
    setLoading(true);
    setEmailTaken(false);
    
    const formData = new FormData(form);
    const result = await registerUser(formData);
    
    setLoading(false);

      if (result.success) {
        toast.success(t('success'));
        form.reset(); // Formu temizle
        goToLogin();
      } else if (result.error === 'emailTaken') {
        setEmailTaken(true);
      } else {
        toast.error(result.error === 'failed' ? t('failed') : tErrors(result.error));
      }
  };

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-ui-card border bg-panel p-6 sm:p-8">
        <h1 className="mb-6 text-center text-[28px] font-extrabold leading-tight tracking-tight">{t('title')}</h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block font-semibold">{t('name')}</label>
            <input
              name="name"
              type="text"
              required
              className="field"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t('email')}</label>
            <input
              name="email"
              type="email"
              required
              aria-invalid={emailTaken}
              onChange={() => setEmailTaken(false)}
              className="field"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">{t('password')}</label>
            <input
              name="password"
              type="password"
              required
              minLength={MIN_PASSWORD_LENGTH}
              autoComplete="new-password"
              className="field"
            />
          </div>
          {emailTaken && (
            <div role="alert" className="rounded-ui bg-soft p-3 font-semibold text-bad">
              {t('emailTaken')}{" "}
              <button type="button" onClick={goToLogin} className="underline">{t('login')}</button>
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? t('loading') : t('submit')}
          </button>
        </form>

        <div className="mt-6 text-center text-sub">
          {t('alreadyAccount')}{" "}
          <button 
            onClick={goToLogin}
            className="btn-text text-ink"
          >
            {t('login')}
          </button>
        </div>
      </div>
    </div>
  );
}
