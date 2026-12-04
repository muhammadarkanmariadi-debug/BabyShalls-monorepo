'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import toast from 'react-hot-toast';
import { extractApiError } from '@/lib/axios';
import { EventCheckInResponse, useCheckInEventTicket } from '@/hooks/useAdminEvents';

export type ScanState =
  | { status: 'ready' }
  | { status: 'success'; code: string; childName: string; eventTitle?: string; message: string }
  | { status: 'already'; code: string; childName: string; message: string }
  | { status: 'error'; code: string; message: string };

export interface ScanHistoryItem {
  code: string;
  status: 'success' | 'already' | 'error';
  message: string;
  time: string;
}

export function useQrCheckInScanner(readerElementId: string) {
  const checkInMutation = useCheckInEventTicket();
  const [cameraActive, setCameraActive] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [scanState, setScanState] = useState<ScanState>({ status: 'ready' });
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });

  const stopCameraSafe = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    scannerRef.current = null;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {
      // ignore cleanup error
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCameraSafe();
    };
  }, [stopCameraSafe]);

  const pushHistory = (item: ScanHistoryItem) => {
    setHistory((prev) => [item, ...prev].slice(0, 10));
  };

  const processTicketCode = async (rawCode: string) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) return;
    const now = Date.now();
    if (lastScannedRef.current.code === clean && now - lastScannedRef.current.at < 3000) return;
    lastScannedRef.current = { code: clean, at: now };

    const time = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    try {
      const res: EventCheckInResponse = await checkInMutation.mutateAsync({ ticketCode: clean });
      if (res.alreadyCheckedIn) {
        const msg = res.message || 'Ticket has already been used for check-in.';
        setScanState({
          status: 'already',
          code: clean,
          childName: res.data?.childName || 'Participant',
          message: msg,
        });
        pushHistory({ code: clean, status: 'already', message: msg, time });
      } else {
        const msg = res.message || 'Check-in successful!';
        setScanState({
          status: 'success',
          code: clean,
          childName: res.data?.childName || 'Participant',
          eventTitle: res.data?.event?.title,
          message: msg,
        });
        pushHistory({
          code: clean,
          status: 'success',
          message: `${res.data?.childName || 'Participant'} — ${msg}`,
          time,
        });
      }
    } catch (err) {
      const msg = extractApiError(err, 'Invalid ticket code or ticket not found.');
      setScanState({ status: 'error', code: clean, message: msg });
      pushHistory({ code: clean, status: 'error', message: msg, time });
    }
  };

  const toggleCamera = async () => {
    if (cameraActive) {
      await stopCameraSafe();
      return;
    }

    try {
      await stopCameraSafe();
      const qr = new Html5Qrcode(readerElementId);
      scannerRef.current = qr;
      setCameraActive(true);
      await qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (text: string) => void processTicketCode(text),
        () => {}
      );
    } catch {
      setCameraActive(false);
      scannerRef.current = null;
      toast.error('Camera unavailable or permission denied. Please use manual code entry.');
    }
  };

  return {
    cameraActive,
    manualCode,
    setManualCode,
    scanState,
    history,
    isVerifying: checkInMutation.isPending,
    processTicketCode,
    toggleCamera,
  };
}

