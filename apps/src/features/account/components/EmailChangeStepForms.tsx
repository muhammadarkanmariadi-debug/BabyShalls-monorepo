'use client';

import React from 'react';
import { KeyRound, Loader2 } from 'lucide-react';

interface EmailChangeStepFormsProps {
  step: 'request' | 'verify';
  newEmail: string;
  onNewEmailChange: (val: string) => void;
  currentPassword: string;
  onCurrentPasswordChange: (val: string) => void;
  otpCode: string;
  onOtpCodeChange: (val: string) => void;
  isRequestPending: boolean;
  isVerifyPending: boolean;
  onRequestOtp: (e: React.FormEvent) => void;
  onVerifyOtp: (e: React.FormEvent) => void;
  onBackToRequest: () => void;
  onClose: () => void;
}

export function EmailChangeStepForms({
  step,
  newEmail,
  onNewEmailChange,
  currentPassword,
  onCurrentPasswordChange,
  otpCode,
  onOtpCodeChange,
  isRequestPending,
  isVerifyPending,
  onRequestOtp,
  onVerifyOtp,
  onBackToRequest,
  onClose,
}: EmailChangeStepFormsProps) {
  if (step === 'request') {
    return (
      <form onSubmit={onRequestOtp} className="space-y-4 text-xs">
        <div>
          <label className="block text-[#7A5644] font-medium mb-1">New Email Address</label>
          <input
            type="email"
            value={newEmail}
            onChange={(e) => onNewEmailChange(e.target.value)}
            placeholder="name@newemail.com"
            required
            className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
        </div>

        <div>
          <label className="block text-[#7A5644] font-medium mb-1">
            Current Password (Security Confirmation)
          </label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => onCurrentPasswordChange(e.target.value)}
            placeholder="••••••••"
            required
            className="w-full px-3 py-2 border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#E6D2C0] text-[#7A5644] hover:bg-[#FFF6EA] font-medium rounded-[2px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isRequestPending}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white font-medium rounded-[2px] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isRequestPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Sending OTP...</span>
              </>
            ) : (
              <span>Send OTP Code</span>
            )}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={onVerifyOtp} className="space-y-4 text-xs">
      <div>
        <label className="block text-[#7A5644] font-medium mb-1">
          6-Digit Verification Code (OTP)
        </label>
        <div className="relative">
          <KeyRound className="w-4 h-4 text-[#7A5644] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            maxLength={6}
            value={otpCode}
            onChange={(e) => onOtpCodeChange(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            required
            autoFocus
            className="w-full pl-9 pr-3 py-2 text-center text-lg tracking-widest font-mono border border-[#E6D2C0] rounded-[2px] text-[#4A2A1C] placeholder:text-[#C9B3A5] focus:outline-none focus:border-[#B05A26]"
          />
        </div>
      </div>

      <div className="pt-2 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToRequest}
          className="text-xs text-[#B05A26] hover:underline cursor-pointer"
        >
          Resend / Change Email
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#E6D2C0] text-[#7A5644] hover:bg-[#FFF6EA] font-medium rounded-[2px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isVerifyPending}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#B05A26] hover:bg-[#8E431A] text-white font-medium rounded-[2px] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isVerifyPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <span>Verify &amp; Save</span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

