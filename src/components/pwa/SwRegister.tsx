'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { RefreshCw, WifiOff, X } from 'lucide-react';

function subscribeOnlineStatus(callback: () => void) {
  window.addEventListener('offline', callback);
  window.addEventListener('online', callback);
  return () => {
    window.removeEventListener('offline', callback);
    window.removeEventListener('online', callback);
  };
}

function getOfflineSnapshot() {
  return !navigator.onLine;
}

function getOfflineServerSnapshot() {
  return false;
}

export function SwRegister() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    getOfflineSnapshot,
    getOfflineServerSnapshot
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') {
      return;
    }

    let refreshing = false;
    const handleControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    let registrationRef: ServiceWorkerRegistration | null = null;
    const handleUpdateFound = () => {
      const installing = registrationRef?.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          setWaitingWorker(installing);
          setDismissed(false);
        }
      });
    };

    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        registrationRef = registration;
        if (registration.waiting && navigator.serviceWorker.controller) {
          setWaitingWorker(registration.waiting);
        }
        registration.addEventListener('updatefound', handleUpdateFound);
      })
      .catch(() => {
        // Registrasi SW bersifat progressive enhancement
      });

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      registrationRef?.removeEventListener('updatefound', handleUpdateFound);
    };
  }, []);

  const handleReload = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  };

  return (
    <>
      {isOffline && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-3 right-4 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-950/95 px-4 py-3 text-white shadow-xl backdrop-blur-md"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-300" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-200">Koneksi Internet Terputus</p>
              <p className="truncate text-[11px] text-amber-100/90">
                Periksa sinyal atau Wi-Fi Anda, lalu coba lagi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="shrink-0 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {waitingWorker && !dismissed && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-20 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-slate-900/95 px-4 py-3 text-white shadow-xl backdrop-blur-md md:bottom-5 md:left-auto"
        >
          <div className="min-w-0">
            <p className="text-xs font-bold text-emerald-300">Pembaruan Tersedia</p>
            <p className="truncate text-[11px] text-slate-200">
              Versi terbaru SIRAH siap digunakan.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleReload}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Muat Ulang</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Tutup notifikasi pembaruan"
              className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
