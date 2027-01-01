'use client';

import { useEffect, useState } from 'react';
import type React from 'react';
import { useRouter } from 'next/navigation';
import { hasCustomerToken } from '@/lib/auth-storage';
import { extractApiError } from '@/lib/axios';
import {
  useForgotPassword,
  useGoogleAuth,
  useLogin,
  useRegister,
  useResendOtp,
  useResetPassword,
  useVerifyOtp,
} from '@/hooks/useAuth';

export type AuthMode = 'login' | 'register' | 'otp' | 'forgot' | 'reset';

export function useCustomerAuthForm() {
  const router = useRouter();
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [redirectTo, setRedirectTo] = useState('/account');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const rawRedirect = params.get('redirect');
    const safeRedirect =
      rawRedirect &&
      rawRedirect.startsWith('/') &&
      !rawRedirect.startsWith('//') &&
      !rawRedirect.startsWith('/admin')
        ? rawRedirect
        : '/account';

    if (hasCustomerToken()) {
      router.replace(safeRedirect);
      return;
    }

    queueMicrotask(() => {
      if (cancelled) return;
      setRedirectTo(safeRedirect);
      if (safeRedirect === '/checkout') {
        setInfoMsg('Please sign in or create an account to proceed with checkout.');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const loginMutation = useLogin();
  const registerMutation = useRegister();
  const verifyOtpMutation = useVerifyOtp();
  const resendOtpMutation = useResendOtp();
  const googleAuthMutation = useGoogleAuth();
  const forgotPasswordMutation = useForgotPassword();
  const resetPasswordMutation = useResetPassword();

  const isSubmitting =
    loginMutation.isPending ||
    registerMutation.isPending ||
    verifyOtpMutation.isPending ||
    resendOtpMutation.isPending ||
    googleAuthMutation.isPending ||
    forgotPasswordMutation.isPending ||
    resetPasswordMutation.isPending;

  const switchMode = (nextMode: AuthMode) => {
    setAuthMode(nextMode);
    setErrorMsg('');
    setInfoMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    try {
      if (authMode === 'login') {
        await loginMutation.mutateAsync({ email: authEmail.trim(), password: authPassword });
        router.push(redirectTo);
        return;
      }

      if (authMode === 'register') {
        const res = await registerMutation.mutateAsync({
          name: authName.trim(),
          email: authEmail.trim(),
          password: authPassword,
          phone: authPhone.trim() || undefined,
        });
        setInfoMsg(
          `Account created! A 6-digit OTP code has been sent to ${res.email}. Enter the code below to activate your session.`
        );
        setAuthMode('otp');
        return;
      }

      if (authMode === 'otp') {
        await verifyOtpMutation.mutateAsync({ email: authEmail.trim(), otp: otpCode.trim() });
        router.push(redirectTo);
        return;
      }

      if (authMode === 'forgot') {
        const trimmedEmail = authEmail.trim();
        const res = await forgotPasswordMutation.mutateAsync({ email: trimmedEmail });
        setInfoMsg(`A password recovery OTP code has been sent to ${res?.email || trimmedEmail}.`);
        setAuthMode('reset');
        return;
      }

      await resetPasswordMutation.mutateAsync({
        email: authEmail.trim(),
        otp: otpCode.trim(),
        newPassword,
      });
      setInfoMsg('Password updated successfully. Please sign in with your new password.');
      setAuthPassword('');
      setOtpCode('');
      setNewPassword('');
      setAuthMode('login');
    } catch (err: unknown) {
      setErrorMsg(extractApiError(err, 'Authentication error occurred. Please try again.'));
    }
  };

  const handleResendOtp = async () => {
    setErrorMsg('');
    setInfoMsg('');
    try {
      const res = await resendOtpMutation.mutateAsync({ email: authEmail.trim() });
      setInfoMsg(`A new OTP code has been sent to ${res.email}.`);
    } catch (err: unknown) {
      setErrorMsg(extractApiError(err, 'Failed to resend OTP code.'));
    }
  };

  const handleGoogleSuccess = async (credential?: string) => {
    setErrorMsg('');
    if (!credential) {
      setErrorMsg('Google token not available.');
      return;
    }
    try {
      await googleAuthMutation.mutateAsync({ credential });
      router.push(redirectTo);
    } catch (err: unknown) {
      setErrorMsg(extractApiError(err, 'Failed to sign in with Google.'));
    }
  };

  return {
    authMode,
    switchMode,
    authName,
    setAuthName,
    authEmail,
    setAuthEmail,
    authPhone,
    setAuthPhone,
    authPassword,
    setAuthPassword,
    otpCode,
    setOtpCode,
    newPassword,
    setNewPassword,
    errorMsg,
    setErrorMsg,
    infoMsg,
    isSubmitting,
    handleSubmit,
    handleResendOtp,
    handleGoogleSuccess,
  };
}

