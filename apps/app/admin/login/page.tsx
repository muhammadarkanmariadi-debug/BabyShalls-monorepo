'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { ADMIN_TOKEN_STORAGE_KEY, extractApiError } from '@/lib/axios';
import { useAdminLogin, useAdminVerifyOtp, useResendOtp } from '@/hooks/useAuth';
import { useAdminI18n } from '@/features/admin/i18n/AdminPreferencesContext';
import { AdminPreferencesControls } from '@/components/admin/ui/AdminPreferencesControls';

export default function AdminLoginPage() {
  const router = useRouter();
  const { t } = useAdminI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  const adminLoginMutation = useAdminLogin();
  const adminVerifyOtpMutation = useAdminVerifyOtp();
  const resendOtpMutation = useResendOtp();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)) {
      router.replace('/admin');
    }
  }, [router]);

  const isSubmitting =
    adminLoginMutation.isPending || adminVerifyOtpMutation.isPending || resendOtpMutation.isPending;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    try {
      if (requiresOtp) {
        await adminVerifyOtpMutation.mutateAsync({
          email: email.trim(),
          otp: otpCode.trim(),
        });
        router.push('/admin');
        return;
      }

      const payload = await adminLoginMutation.mutateAsync({
        email: email.trim(),
        password,
      });

      if ('requiresOtp' in payload && payload.requiresOtp) {
        setRequiresOtp(true);
        setInfoMessage(t('login.otpSent', { email: payload.email }));
        return;
      }

      router.push('/admin');
    } catch (apiErr: unknown) {
      setErrorMessage(extractApiError(apiErr, t('login.invalidError')));
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col justify-between font-sans text-[#4A2A1C]">
      <div className="px-6 py-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#7A5644] hover:text-[#B05A26] transition-colors"
        >
          <ArrowLeft size={15} />
          <span>{t('login.backStorefront')}</span>
        </Link>

        <div className="flex items-center gap-3">
          <AdminPreferencesControls />
          <Link
            href="/login"
            className="text-xs font-medium text-[#7A5644] hover:text-[#B05A26] transition-colors"
          >
            {t('login.customerSignIn')} &rarr;
          </Link>
        </div>
      </div>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-[440px] bg-white border border-[#E6D2C0] rounded-lg p-8 sm:p-10 shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="relative w-28 h-10">
              <Image
                src="/images/brand/babyshalls-logo.webp"
                alt="Baby Shall's"
                fill
                priority
                sizes="112px"
                className="object-contain object-left"
              />
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FBE6D8] border border-[#E6D2C0] text-[0.6875rem] font-bold text-[#8E431A]">
              <ShieldCheck size={13} />
              <span>{t('login.badge')}</span>
            </span>
          </div>

          <div className="pt-1">
            <h1 className="font-heading text-2xl sm:text-[1.75rem] font-bold text-[#4A2A1C] leading-tight">
              {requiresOtp ? t('login.otpTitle') : t('login.title')}
            </h1>
            <p className="text-xs text-[#7A5644] mt-1 leading-relaxed">
              {t('login.subtitle')}
            </p>
          </div>

          {errorMessage && (
            <div className="p-3 bg-[#FDF0ED] border border-[#F5C2B8] rounded-md text-xs text-[#C0392B] flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div className="p-3 bg-[#DDF1E5] border border-[#82BC85] rounded-md text-xs text-[#2A6E37]">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {!requiresOtp ? (
              <>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="admin-email" className="text-xs font-semibold text-[#4A2A1C]">
                    {t('login.emailLabel')}
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@babyshalls.com"
                    autoComplete="username"
                    required
                    className="w-full h-10 px-3.5 bg-white border border-[#E6D2C0] rounded-md text-sm text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="admin-password" className="text-xs font-semibold text-[#4A2A1C]">
                    {t('login.passwordLabel')}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('login.passwordPlaceholder')}
                      autoComplete="current-password"
                      required
                      className="w-full h-10 px-3.5 pr-10 bg-white border border-[#E6D2C0] rounded-md text-sm text-[#4A2A1C] placeholder-[#C9B3A5] focus:outline-none focus:border-[#B05A26] transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer"
                      aria-label={t('login.togglePassword')}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold text-[#4A2A1C] flex items-center gap-1.5">
                  <KeyRound size={14} className="text-[#B05A26]" />
                  <span>{t('login.otpLabel', { email })}</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="123456"
                  required
                  className="w-full h-11 px-3.5 bg-white border border-[#E6D2C0] rounded-md text-base tracking-[0.25em] font-semibold text-[#4A2A1C] focus:outline-none focus:border-[#B05A26] transition-colors"
                />
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => resendOtpMutation.mutate({ email: email.trim() })}
                    className="text-[#B05A26] hover:underline cursor-pointer font-medium"
                  >
                    {t('login.resendOtp')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRequiresOtp(false);
                      setOtpCode('');
                    }}
                    className="text-[#7A5644] hover:underline cursor-pointer"
                  >
                    {t('login.switchAccount')}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-1 h-11 px-5 bg-[#B05A26] hover:bg-[#8E431A] text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>{requiresOtp ? t('login.verifySubmit') : t('login.submit')}</span>
              )}
            </button>
          </form>

          <p className="text-xs text-[#7A5644] text-center pt-2 border-t border-[#F2E4D6]">
            {t('login.footerNotice')}{' '}
            <Link href="/login" className="text-[#B05A26] font-semibold hover:underline">
              {t('login.signInHere')}
            </Link>
            .
          </p>
        </div>
      </main>

      <footer className="p-6 text-center text-xs text-[#7A5644]">
        &copy; {new Date().getFullYear()} BabyShalls Boutique Malang &middot; Administration Portal
      </footer>
    </div>
  );
}
