"use client";

import { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { newVerification } from "@/actions/new-verification";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

type Status = "success" | "invalidToken" | "wrongPassword" | "tooManyRequests" | "error";

function VerificationForm() {
  const token = useSearchParams().get("token");
  const router = useRouter();
  const t = useTranslations('NewVerification');

  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<Status | undefined>(token ? undefined : "invalidToken");
  const success = status === "success";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(undefined);
    setPending(true);
    try {
      const result = await newVerification(token, password);
      setStatus(result.success ? "success" : result.error);
      if (result.success) setTimeout(() => router.push("/?login=true"), 2000);
    } catch {
      setStatus("error");
    }
    setPending(false);
  };

  return (
    <div className="w-full max-w-md rounded-ui-card border bg-panel p-6 sm:p-8">
      <h1 className="mb-6 text-center text-[28px] font-extrabold leading-tight tracking-tight">{t('title')}</h1>

      {status && (
        <div
          role="status"
          className={`mb-4 rounded-ui bg-soft p-3 font-semibold ${success ? "text-good" : "text-bad"}`}
        >
          {t(status)}
          {status === "wrongPassword" && (
            <Link href="/forgot-password" className="mt-1 block underline">{t('setNewPassword')}</Link>
          )}
        </div>
      )}

      {!success && status !== "invalidToken" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p>{t('hint')}</p>
          <div>
            <label htmlFor="password" className="mb-1 block font-semibold">{t('passwordLabel')}</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="field"
            />
          </div>
          <button type="submit" disabled={pending} className="btn-primary w-full">
            {t('submit')}
          </button>
        </form>
      )}

      <div className="mt-4 text-center">
        <Link href="/?login=true" className="btn-text">{t('backToLogin')}</Link>
      </div>
    </div>
  );
}

export default function NewVerificationPage() {
  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <Suspense fallback={<div>Loading...</div>}>
        <VerificationForm />
      </Suspense>
    </div>
  );
}
