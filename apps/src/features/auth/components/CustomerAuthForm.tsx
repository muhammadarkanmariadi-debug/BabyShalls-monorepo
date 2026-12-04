'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AlertCircle, CheckCircle2, KeyRound } from 'lucide-react';
import type { AuthMode } from '../hooks/useCustomerAuthForm';
import { AuthModeFooter } from './AuthModeFooter';

interface CustomerAuthFormProps {
  authMode: AuthMode;
  switchMode: (mode: AuthMode) => void;
  authName: string;
  setAuthName: (val: string) => void;
  authEmail: string;
  setAuthEmail: (val: string) => void;
  authPhone: string;
  setAuthPhone: (val: string) => void;
  authPassword: string;
  setAuthPassword: (val: string) => void;
  otpCode: string;
  setOtpCode: (val: string) => void;
  newPassword: string;
  setNewPassword: (val: string) => void;
  errorMsg: string;
  setErrorMsg: (msg: string) => void;
  infoMsg: string;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onResendOtp: () => void;
  onGoogleSuccess: (credential?: string) => void;
}

export function CustomerAuthForm(props: CustomerAuthFormProps) {
  const { authMode, switchMode } = props;
  const submitLabel = props.isSubmitting
    ? 'Processing...'
    : authMode === 'login'
      ? 'Sign In to Account'
      : authMode === 'register'
        ? 'Create BabyShalls Account'
        : authMode === 'otp'
          ? 'Verify OTP'
          : authMode === 'forgot'
            ? 'Send Recovery Code'
            : 'Save New Password';

  return (
    <div className="w-full md:w-1/2 bg-white md:min-h-screen p-6 sm:p-10 lg:p-16 flex flex-col justify-center items-center">
      <div className="w-full max-w-md">
        <div className="hidden md:flex justify-center mb-6">
          <Link href="/" className="inline-block relative">
            <div className="relative w-32 h-10">
              <Image
                src="/images/brand/babyshalls-logo.webp"
                alt="Baby Shall's"
                fill
                sizes="128px"
                className="object-contain"
              />
            </div>
          </Link>
        </div>

        {(authMode === 'login' || authMode === 'register') && (
          <div className="flex bg-[#F2E4D6] p-1 rounded-[4px] mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`flex-1 py-2 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer ${
                authMode === 'login' ? 'bg-white text-[#4A2A1C] shadow-xs' : 'text-[#7A5644] hover:text-[#4A2A1C]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`flex-1 py-2 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer ${
                authMode === 'register' ? 'bg-white text-[#4A2A1C] shadow-xs' : 'text-[#7A5644] hover:text-[#4A2A1C]'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {props.errorMsg && (
          <div className="mb-4 p-3 bg-[#FDF0ED] border border-[#F5C2B8] rounded-[2px] text-xs text-[#C0392B] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{props.errorMsg}</span>
          </div>
        )}

        {props.infoMsg && (
          <div className="mb-4 p-3 bg-[#DDF1E5] border border-[#82BC85] rounded-[2px] text-xs text-[#2A6E37] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{props.infoMsg}</span>
          </div>
        )}

        <form onSubmit={props.onSubmit} className="space-y-4 text-xs">
          {authMode === 'register' && (
            <div>
              <label className="block text-[#4A2A1C] font-semibold mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={props.authName}
                onChange={(e) => props.setAuthName(e.target.value)}
                placeholder="e.g. Rina Wahyuni"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          )}

          {(authMode === 'login' || authMode === 'register' || authMode === 'forgot') && (
            <div>
              <label className="block text-[#4A2A1C] font-semibold mb-1">Email Address *</label>
              <input
                type="email"
                required
                value={props.authEmail}
                onChange={(e) => props.setAuthEmail(e.target.value)}
                placeholder="email@example.com"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          )}

          {authMode === 'register' && (
            <div>
              <label className="block text-[#4A2A1C] font-semibold mb-1">WhatsApp Number *</label>
              <input
                type="tel"
                required
                value={props.authPhone}
                onChange={(e) => props.setAuthPhone(e.target.value)}
                placeholder="e.g. 081234567890"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
              <span className="text-[10px] text-[#7A5644] mt-0.5 block">
                Important for delivery updates &amp; children&apos;s workshop tickets.
              </span>
            </div>
          )}

          {(authMode === 'login' || authMode === 'register') && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[#4A2A1C] font-semibold">Password *</label>
                {authMode === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] text-[#B05A26] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                value={props.authPassword}
                onChange={(e) => props.setAuthPassword(e.target.value)}
                placeholder={authMode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
              {authMode === 'register' && (
                <span className="text-[10px] text-[#7A5644] mt-0.5 block">Use at least 8 characters.</span>
              )}
            </div>
          )}

          {(authMode === 'otp' || authMode === 'reset') && (
            <div>
              <label className="block text-[#4A2A1C] font-semibold mb-1 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#B05A26]" />
                <span>6-Digit OTP Code *</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={props.otpCode}
                onChange={(e) => props.setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] tracking-[0.25em] font-semibold focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          )}

          {authMode === 'reset' && (
            <div>
              <label className="block text-[#4A2A1C] font-semibold mb-1">New Password *</label>
              <input
                type="password"
                required
                minLength={8}
                value={props.newPassword}
                onChange={(e) => props.setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={props.isSubmitting}
            className="w-full py-3.5 bg-[#B05A26] hover:bg-[#8E431A] text-white font-semibold text-xs rounded-[2px] transition-colors cursor-pointer shadow-xs mt-2 disabled:opacity-50"
          >
            {submitLabel}
          </button>

          <AuthModeFooter
            authMode={authMode}
            isSubmitting={props.isSubmitting}
            switchMode={switchMode}
            onResendOtp={props.onResendOtp}
            onGoogleSuccess={(cred) => void props.onGoogleSuccess(cred)}
            onGoogleError={() => props.setErrorMsg('Google sign in cancelled or failed.')}
          />
        </form>
      </div>
    </div>
  );
}
