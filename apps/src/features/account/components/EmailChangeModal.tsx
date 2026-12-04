'use client';

import React, { useState } from 'react';
import { AlertCircle, CheckCircle, Mail, X } from 'lucide-react';
import { useRequestEmailChange, useVerifyEmailChange } from '@/hooks/useAccount';
import { EmailChangeStepForms } from './EmailChangeStepForms';

interface EmailChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentEmail: string;
  onSuccess: (newEmail: string) => void;
}

export const EmailChangeModal: React.FC<EmailChangeModalProps> = ({
  isOpen,
  onClose,
  currentEmail,
  onSuccess,
}) => {
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const requestMutation = useRequestEmailChange();
  const verifyMutation = useVerifyEmailChange();

  const progressPercent = (() => {
    if (step === 'verify') {
      return otpCode.trim().length >= 6 ? 100 : otpCode.trim().length > 0 ? 75 : 50;
    }
    const hasValidEmail = newEmail.trim().length > 0 && newEmail.includes('@');
    const hasPassword = currentPassword.length > 0;
    if (hasValidEmail && hasPassword) return 50;
    if (hasValidEmail || hasPassword) return 25;
    return 0;
  })();

  if (!isOpen) return null;

  const handleClose = () => {
    setStep('request');
    setNewEmail('');
    setCurrentPassword('');
    setOtpCode('');
    setErrorMsg('');
    setInfoMsg('');
    onClose();
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!newEmail.trim() || !newEmail.includes('@')) {
      setErrorMsg('Please enter a valid new email address.');
      return;
    }
    if (!currentPassword) {
      setErrorMsg('Please enter your current password for security verification.');
      return;
    }
    if (newEmail.trim().toLowerCase() === currentEmail.trim().toLowerCase()) {
      setErrorMsg('New email cannot be the same as your current account email.');
      return;
    }

    try {
      const res = await requestMutation.mutateAsync({
        newEmail: newEmail.trim().toLowerCase(),
        currentPassword,
      });
      setStep('verify');
      const devHint = res.previewOtp ? ` (Dev Testing Code: ${res.previewOtp})` : '';
      setInfoMsg(`A 6-digit OTP code has been issued for ${newEmail.trim()}.${devHint}`);
      if (res.previewOtp) setOtpCode(res.previewOtp);
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setErrorMsg(apiErr?.response?.data?.error || apiErr?.message || 'Failed to send OTP code.');
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (!otpCode.trim() || otpCode.trim().length < 4) {
      setErrorMsg('Please enter the complete OTP code.');
      return;
    }

    try {
      const res = await verifyMutation.mutateAsync({
        newEmail: newEmail.trim().toLowerCase(),
        otp: otpCode.trim(),
      });
      onSuccess(res.user.email);
      handleClose();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { error?: string } }; message?: string };
      setErrorMsg(
        apiErr?.response?.data?.error || apiErr?.message || 'Invalid or expired OTP code.'
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A2A1C]/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-[#E6D2C0] rounded-[2px] p-6 sm:p-7 max-w-md w-full shadow-2xl relative text-left">
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-[#7A5644] hover:text-[#4A2A1C] p-1 cursor-pointer transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <Mail className="w-5 h-5 text-[#B05A26]" />
          <h3 className="text-base font-semibold text-[#4A2A1C]">
            {step === 'request' ? 'Change Email Address' : 'Verify New Email OTP'}
          </h3>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#7A5644] mb-1.5">
            <span>
              {step === 'request'
                ? 'Step 1 of 2: Enter New Email & Password'
                : 'Step 2 of 2: Verify OTP Code'}
            </span>
            <span className="text-[#B05A26] font-mono font-bold">{progressPercent}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#F2E4D6] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#B05A26] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <p className="text-xs text-[#7A5644] mb-4">
          {step === 'request'
            ? 'For your security, please enter your current password and your new email address.'
            : `Enter the 6-digit code sent to ${newEmail}.`}
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] text-xs rounded-[2px] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3 bg-[#DDF1E5] border border-[#A7DBB8] text-[#2A6E37] text-xs rounded-[2px] flex items-start gap-2">
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{infoMsg}</span>
          </div>
        )}

        <EmailChangeStepForms
          step={step}
          newEmail={newEmail}
          onNewEmailChange={setNewEmail}
          currentPassword={currentPassword}
          onCurrentPasswordChange={setCurrentPassword}
          otpCode={otpCode}
          onOtpCodeChange={setOtpCode}
          isRequestPending={requestMutation.isPending}
          isVerifyPending={verifyMutation.isPending}
          onRequestOtp={handleRequestOtp}
          onVerifyOtp={handleVerifyOtp}
          onBackToRequest={() => setStep('request')}
          onClose={handleClose}
        />
      </div>
    </div>
  );
};
