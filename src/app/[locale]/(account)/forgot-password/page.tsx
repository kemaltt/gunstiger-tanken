"use client";

import { useState } from "react";
import { resetPassword } from "@/actions/reset-password";
import { useTranslations } from "next-intl";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const t = useTranslations('ForgotPassword');
  const tErrors = useTranslations('Errors');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email) {
      setError(t('emailRequired'));
      return;
    }

    const result = await resetPassword(email);

    if (result.success) {
      setSuccess(t('success'));
    } else {
      setError(tErrors(result.error));
    }
  };

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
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
            <label className="mb-1 block font-semibold">{t('emailLabel')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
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
    </div>
  );
}
