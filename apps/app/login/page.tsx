'use client';

import React from 'react';
import { AuthWelcomePanel } from '@/features/auth/components/AuthWelcomePanel';
import { CustomerAuthForm } from '@/features/auth/components/CustomerAuthForm';
import { useCustomerAuthForm } from '@/features/auth/hooks/useCustomerAuthForm';

export default function LoginPage() {
  const auth = useCustomerAuthForm();

  return (
    <div className="min-h-screen w-full bg-white flex flex-col md:flex-row font-sans">
      <AuthWelcomePanel />
      <CustomerAuthForm
        authMode={auth.authMode}
        switchMode={auth.switchMode}
        authName={auth.authName}
        setAuthName={auth.setAuthName}
        authEmail={auth.authEmail}
        setAuthEmail={auth.setAuthEmail}
        authPhone={auth.authPhone}
        setAuthPhone={auth.setAuthPhone}
        authPassword={auth.authPassword}
        setAuthPassword={auth.setAuthPassword}
        otpCode={auth.otpCode}
        setOtpCode={auth.setOtpCode}
        newPassword={auth.newPassword}
        setNewPassword={auth.setNewPassword}
        errorMsg={auth.errorMsg}
        setErrorMsg={auth.setErrorMsg}
        infoMsg={auth.infoMsg}
        isSubmitting={auth.isSubmitting}
        onSubmit={auth.handleSubmit}
        onResendOtp={() => void auth.handleResendOtp()}
        onGoogleSuccess={(cred) => void auth.handleGoogleSuccess(cred)}
      />
    </div>
  );
}
