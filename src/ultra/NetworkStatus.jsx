import React, { useEffect, useRef, useState } from 'react';
import { CloudOff, Wifi } from 'lucide-react';

export function NetworkStatus() {
  const [status, setStatus] = useState(() => (typeof navigator !== 'undefined' && navigator.onLine ? 'hidden' : 'offline'));
  const timerRef = useRef(null);

  useEffect(() => {
    const onOffline = () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setStatus('offline');
    };
    const onOnline = () => {
      setStatus('online');
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setStatus((current) => (current === 'online' ? 'hidden' : current));
      }, 2400);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (status === 'hidden') return null;
  const offline = status === 'offline';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-1/2 top-[max(8px,env(safe-area-inset-top))] z-[100] -translate-x-1/2 flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold shadow-lg ${offline
        ? 'border-amber-400/40 bg-slate-950/95 text-amber-100'
        : 'border-emerald-400/40 bg-slate-950/95 text-emerald-100'}`}
    >
      {offline ? <CloudOff size={14} aria-hidden="true" /> : <Wifi size={14} aria-hidden="true" />}
      <span>{offline ? 'Offline · cached study content is available' : 'Back online'}</span>
    </div>
  );
}
