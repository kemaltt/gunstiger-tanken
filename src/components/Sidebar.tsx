"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, LogOut, User } from "lucide-react";
import { toast } from "sonner";
import { signIn, signOut, useSession } from "next-auth/react";
import { useSidebar } from "@/contexts/SidebarContext";
import { useRouter as useNextRouter } from "next/navigation";
import { Drawer } from "@/components/Drawer";
import { Link } from "@/i18n/routing";
import { useTranslations } from "next-intl";

export function Sidebar() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [verificationError, setVerificationError] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const nextRouter = useNextRouter();
  const { data: session } = useSession();
  const { isSidebarOpen, closeSidebar } = useSidebar();
  
  const t = useTranslations('Sidebar');
  const tAuth = useTranslations('Auth');
  const tErrors = useTranslations('Errors');

  const handleResendVerification = async () => {
    const { resendVerification } = await import("@/actions/resend-verification");
    const result = await resendVerification(email);
    
    if (result.success) {
      setResendSuccess(true);
      toast.success(tAuth('sent'));
      setTimeout(() => setResendSuccess(false), 5000);
    } else {
      toast.error(tErrors(result.error));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const newErrors: { email?: string; password?: string } = {};
    if (!email.trim()) {
      newErrors.email = t('email') + " erforderlich"; // Fallback simple validation msg
    }
    if (!password.trim()) {
      newErrors.password = t('password') + " erforderlich";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setVerificationError(false);
    setResendSuccess(false);
    setLoading(true);

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      if (result.code === "email_not_verified") {
        setVerificationError(true);
      } else if (result.code === "rate_limited") {
        toast.error(tErrors('tooManyRequests'));
      } else {
        toast.error(tAuth('loginError'));
      }
    } else if (result?.ok) {
      closeSidebar();
      nextRouter.refresh();
      setLoading(false);
    }
    
    // If we are here and not redirected/ok, stop loading if error
    if (result?.error) {
        setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut({ redirect: false });
    toast.success(tAuth('logoutSuccess'));
    nextRouter.refresh();
  };

  return (
    <Drawer
      title={session?.user ? t('title') : t('login')}
      side="right"
      open={isSidebarOpen}
      onClose={closeSidebar}
    >
      {session?.user ? (
        // Logged In View
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sel text-sel-ink">
              <User className="h-6 w-6" />
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-lg font-extrabold">{session.user.name || "Benutzer"}</p>
              <p className="truncate text-sub">{session.user.email}</p>
            </div>
          </div>
          
          <button 
            onClick={handleLogout}
            className="btn-text"
          >
            <LogOut className="h-4 w-4" />
            {t('logout')}
          </button>
        </div>
      ) : (
        // Login Form View
        <>
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <div>
              <input
                type="email"
                placeholder={t('email')}
                aria-label={t('email')}
                aria-invalid={Boolean(errors.email)}
                autoComplete="email"
                className={`field ${errors.email ? "border-bad" : ""}`}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors({ ...errors, email: undefined });
                }}
              />
              {errors.email && <p className="mt-1 text-sm font-semibold text-bad">{errors.email}</p>}
            </div>
            
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder={t('password')}
                aria-label={t('password')}
                aria-invalid={Boolean(errors.password)}
                autoComplete="current-password"
                className={`field pr-12 ${errors.password ? "border-bad" : ""}`}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors({ ...errors, password: undefined });
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-1 top-0.5 flex h-11 w-11 items-center justify-center"
                aria-label={t('showPassword')}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
              {errors.password && <p className="mt-1 text-sm font-semibold text-bad">{errors.password}</p>}
            </div>
            
            <div className="flex min-h-11 items-center gap-2">
              <input type="checkbox" id="keep-logged-in" className="h-5 w-5 accent-accent" />
              <label htmlFor="keep-logged-in">{t('keepLoggedIn')}</label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? t('loggingIn') : t('login')}
            </button>
          </form>

          {verificationError && (
            <div className="mt-4 rounded-ui bg-soft p-4">
              <p className="font-semibold">{tAuth('verifyEmail')}</p>
              <button
                onClick={handleResendVerification}
                className="btn-text"
              >
                {tAuth('resend')}
              </button>
            </div>
          )}

          {resendSuccess && (
            <div className="mt-4 rounded-ui bg-soft p-4 font-semibold text-good">
              {tAuth('sent')}
            </div>
          )}

          <div className="mt-4 flex flex-wrap justify-between gap-x-4">
            <Link href="/register" onClick={closeSidebar} className="btn-text">
              {t('register')}
            </Link>
            <Link href="/forgot-password" onClick={closeSidebar} className="btn-text">{t('forgotPassword')}</Link>
          </div>
        </>
      )}
    </Drawer>
  );
}
