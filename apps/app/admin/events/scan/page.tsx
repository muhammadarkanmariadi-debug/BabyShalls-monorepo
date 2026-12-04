'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  QrCode,
} from 'lucide-react';
import { useAdminGuard } from '@/hooks/useAuthGuard';
import { useQrCheckInScanner } from '@/features/admin/events/scan/useQrCheckInScanner';

const QR_READER_ELEMENT_ID = 'bs-mobile-qr-reader';

export default function MobileQrScanPage() {
  const { isReady: ready } = useAdminGuard();
  const {
    cameraActive,
    manualCode,
    setManualCode,
    scanState,
    history,
    isVerifying,
    processTicketCode,
    toggleCamera,
  } = useQrCheckInScanner(QR_READER_ELEMENT_ID);

  if (!ready) return null;

  const borderClass =
    scanState.status === 'success'
      ? 'border-[#2A6E37]'
      : scanState.status === 'already'
        ? 'border-[#F7C94B]'
        : scanState.status === 'error'
          ? 'border-[#C0392B]'
          : 'border-[#B05A26]';

  return (
    <div className="min-h-screen bg-white text-[#4A2A1C] font-sans">
      <header className="h-[64px] bg-white border-b border-[#E6D2C0] px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
        <Link
          href="/admin?tab=workshops"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5644] hover:text-[#B05A26]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Workshops
        </Link>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#B05A26]">
          Workshop Check-in Scanner
        </span>
      </header>

      <main className="max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-[#4A2A1C] text-white rounded-md p-5 space-y-4 shadow-sm">
          <div
            className={`relative w-full aspect-square rounded-md border-2 ${borderClass} bg-[#000000]/30 overflow-hidden`}
          >
            {/* Keep empty for Html5Qrcode DOM ownership */}
            <div id={QR_READER_ELEMENT_ID} className="w-full h-full" />

            {!cameraActive && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 space-y-2 pointer-events-none">
                <QrCode className="w-12 h-12 text-[#FBE6D8]/70" />
                <p className="text-xs text-[#FBE6D8]/85">Point camera at participant&apos;s e-ticket QR</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={toggleCamera}
            className="w-full h-10 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {cameraActive ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            <span>{cameraActive ? 'Turn Off Camera' : 'Activate QR Camera'}</span>
          </button>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="bg-white border border-[#F2E4D6] rounded-md p-5 space-y-4 shadow-xs">
            <h2 className="font-heading text-base font-bold text-[#4A2A1C]">
              Participant Ticket Verification
            </h2>

            {scanState.status === 'ready' && (
              <div className="p-3 rounded-md bg-[#FFF6EA] border border-[#E6D2C0] text-xs text-[#7A5644]">
                Ready to scan workshop tickets (format <code>BS-EVT-...</code>).
              </div>
            )}
            {scanState.status === 'success' && (
              <div className="p-3 rounded-md bg-[#DDF1E5] border border-[#82BC85] text-[#2A6E37] flex items-start gap-2.5 text-xs">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">Check-in Successful ({scanState.code})</p>
                  <p>
                    {scanState.childName} — {scanState.message}
                  </p>
                </div>
              </div>
            )}
            {scanState.status === 'already' && (
              <div className="p-3 rounded-md bg-[#FFF1C7] border border-[#F7C94B] text-[#8A5A00] flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">Ticket Already Used ({scanState.code})</p>
                  <p>{scanState.message}</p>
                </div>
              </div>
            )}
            {scanState.status === 'error' && (
              <div className="p-3 rounded-md bg-[#FDF0ED] border border-[#F5C2B8] text-[#C0392B] flex items-start gap-2.5 text-xs">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <div>
                  <p className="font-bold">Invalid Ticket ({scanState.code})</p>
                  <p>{scanState.message}</p>
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void processTicketCode(manualCode);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                placeholder="Manual entry: BS-EVT-..."
                aria-label="Ticket code"
                className="flex-1 h-10 px-3 rounded-md border border-[#E6D2C0] bg-white text-xs font-mono uppercase text-[#4A2A1C] focus:outline-none focus:border-[#B05A26]"
              />
              <button
                type="submit"
                disabled={isVerifying}
                className="h-10 px-5 rounded-md bg-[#B05A26] hover:bg-[#8E431A] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Verify
              </button>
            </form>
          </div>

          <div className="bg-white border border-[#F2E4D6] rounded-md p-5 space-y-3 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#4A2A1C]">
              <Clock className="w-4 h-4 text-[#B05A26]" />
              <span>Current Session Scan History ({history.length})</span>
            </div>
            {history.length === 0 ? (
              <p className="text-xs text-[#7A5644]">No tickets scanned yet.</p>
            ) : (
              <div className="divide-y divide-[#F2E4D6] text-xs max-h-60 overflow-y-auto">
                {history.map((h, i) => (
                  <div key={`${h.code}-${i}`} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-[#4A2A1C]">{h.code}</span>
                      <p className="text-[11px] text-[#7A5644] truncate">{h.message}</p>
                    </div>
                    <span className="text-[10px] text-[#7A5644] shrink-0">{h.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
