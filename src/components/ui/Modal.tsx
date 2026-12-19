'use client';

import { useEffect, type ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose?: () => void;
  title?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-md',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`relative w-full ${maxWidthClass} rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-slate-200`}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        )}
        {title && (
          <h3 className="mb-3 pr-8 text-lg font-bold text-slate-900">{title}</h3>
        )}
        {children}
      </div>
    </div>
  );
}

interface StatusModalProps {
  open: boolean;
  variant: 'success' | 'warning' | 'error';
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

export function StatusModal({
  open,
  variant,
  title,
  message,
  confirmLabel = 'OK',
  onConfirm,
}: StatusModalProps) {
  const iconMap = {
    success: (
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
        <CheckCircle2 className="h-9 w-9" />
      </div>
    ),
    warning: (
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
        <AlertTriangle className="h-9 w-9" />
      </div>
    ),
    error: (
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <XCircle className="h-9 w-9" />
      </div>
    ),
  };

  return (
    <Modal open={open} maxWidthClass="max-w-sm">
      <div className="text-center">
        {iconMap[variant]}
        <h3 className="text-xl font-bold text-slate-900">{title}</h3>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <button
          type="button"
          onClick={onConfirm}
          className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[#065F46] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
