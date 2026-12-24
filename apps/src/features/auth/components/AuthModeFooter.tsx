'use client';

import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import type { AuthMode } from '../hooks/useCustomerAuthForm';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

interface AuthModeFooterProps {
  authMode: AuthMode;
  isSubmitting: boolean;
  switchMode: (mode: AuthMode) => void;
  onResendOtp: () => void;
  onGoogleSuccess: (credential?: string) => void;
  onGoogleError: () => void;
}

export function AuthModeFooter({
  authMode,
  isSubmitting,
  switchMode,
  onResendOtp,
  onGoogleSuccess,
  onGoogleError,
}: AuthModeFooterProps) {
  return (
    <>
      {authMode === 'otp' && (
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={onResendOtp}
            disabled={isSubmitting}
            className="text-[11px] font-medium text-[#B05A26] hover:underline cursor-pointer"
          >
            Resend OTP code
          </button>
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="text-[11px] text-[#7A5644] hover:underline cursor-pointer"
          >
            Back to Sign In
          </button>
        </div>
      )}

      {(authMode === 'forgot' || authMode === 'reset') && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className="text-[11px] text-[#7A5644] hover:underline cursor-pointer"
          >
            &larr; Back to Sign In
          </button>
        </div>
      )}

      {(authMode === 'login' || authMode === 'register') && GOOGLE_CLIENT_ID && (
        <div className="pt-3 border-t border-[#F2E4D6] flex flex-col items-center gap-2.5">
          <span className="text-[11px] text-[#7A5644]">Or sign in with Google</span>
          <div className="max-w-full overflow-hidden flex justify-center">
            <GoogleLogin
              width="300"
              onSuccess={(res) => onGoogleSuccess(res.credential)}
              onError={onGoogleError}
            />
          </div>
        </div>
      )}

      <p className="text-[11px] text-[#7A5644] text-center pt-2 leading-relaxed">
        Don&apos;t have an account? Select <strong>Create Account</strong> above to register and
        continue.
      </p>
    </>
  );
}

