"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { newPassword } from "@/actions/new-password";
import { useTranslations } from "next-intl";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const router = useRouter();
  const t = useTranslations('ResetPassword');
  const tErrors = useTranslations('Errors');

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!password) {
      setError(t('passwordRequired'));
      return;
    }

    const result = await newPassword(password, token);

    if (result.success) {
      setSuccess(t('success'));
      setTimeout(() => {
        router.push("/?login=true");
      }, 2000);
    } else {
      setError(tErrors(result.error));
    }
  };

  return (
    <div className="w-full max-w-md rounded-ui-card border bg-panel p-6 sm:p-8">
      <h1 className="mb-6 text-center text-[28px] font-extrabold leading-tight tracking-tight">{t('title')}</h1>
      
      {error && (
        <div className="mb-4 rounded-ui bg-soft p-3 font-semibold text-bad">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 rounded-ui bg-soft p-3 font-semibold text-good">
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block font-semibold">{t('passwordLabel')}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={MIN_PASSWORD_LENGTH}
            autoComplete="new-password"
            className="field"
          />
        </div>
        <button
          type="submit"
          className="btn-primary w-full"
        >
          {t('submit')}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <Suspense fallback={<div>Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
