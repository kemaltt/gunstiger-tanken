"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { newVerification } from "@/actions/new-verification";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

function VerificationForm() {
  const [error, setError] = useState<string | undefined>();
  const [success, setSuccess] = useState<string | undefined>();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();
  const t = useTranslations('NewVerification');

  const onSubmit = useCallback(() => {
    if (success || error) return;

    if (!token) {
      setError(t('invalidToken'));
      return;
    }

    newVerification(token)
      .then((data) => {
        if (data.success) {
          setSuccess(t('success'));
          setTimeout(() => {
            router.push("/?login=true");
          }, 2000);
        } else {
          setError(t('invalidToken'));
        }
      })
      .catch(() => {
        setError(t('error'));
      });
  }, [token, success, error, router, t]);

  useEffect(() => {
    onSubmit();
  }, [onSubmit]);

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-ui-card border bg-panel p-6 sm:p-8 text-center">
        <h1 className="mb-6 text-[28px] font-extrabold leading-tight tracking-tight">{t('title')}</h1>
        
        {!success && !error && (
          <div className="flex justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-accent border-t-transparent"></div>
          </div>
        )}

        {success && (
          <div className="rounded-ui bg-soft p-3 font-semibold text-good">
            {success}
          </div>
        )}

        {error && (
          <div className="rounded-ui bg-soft p-3 font-semibold text-bad">
            {error}
          </div>
        )}
        
        <div className="mt-4">
            <Link href="/?login=true" className="btn-text">{t('backToLogin')}</Link>
        </div>
      </div>
    </div>
  );
}

export default function NewVerificationPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerificationForm />
    </Suspense>
  );
}
