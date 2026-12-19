'use client';

import { AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

interface LogoutModalProps {
  open: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function LogoutModal({
  open,
  loading = false,
  onConfirm,
  onCancel,
}: LogoutModalProps) {
  return (
    <Modal open={open} onClose={loading ? undefined : onCancel} maxWidthClass="max-w-sm">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <AlertCircle className="h-9 w-9" />
        </div>
        <h3 className="text-xl font-bold text-slate-900">Yakin ingin keluar?</h3>
        <p className="mt-2 text-sm text-slate-600">
          Sesi laporan ibadahmu saat ini akan diakhiri.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#10B981] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            {loading ? 'Keluar...' : 'Ya, Keluar'}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="inline-flex flex-1 items-center justify-center rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600 disabled:opacity-60"
          >
            Batal
          </button>
        </div>
      </div>
    </Modal>
  );
}
