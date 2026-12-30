import React, { useEffect, useState } from 'react';
import { Lock, X } from 'lucide-react';
import type { ActivityKind, AppointmentStatus } from '../types';

export function StatusPill({ status }: { status: AppointmentStatus }) {
  const styles: Record<AppointmentStatus, { bg: string; label: string }> = {
    COMPLETED: { bg: 'bg-emerald-50 text-emerald-700 ring-emerald-200', label: 'Completed' },
    IN_PROGRESS: { bg: 'bg-teal-50 text-teal-700 ring-teal-200', label: 'In Progress' },
    CHECKED_IN: { bg: 'bg-amber-50 text-amber-700 ring-amber-200', label: 'Checked In' },
    SCHEDULED: { bg: 'bg-sky-50 text-sky-700 ring-sky-200', label: 'Scheduled' },
    CANCELLED: { bg: 'bg-rose-50 text-rose-700 ring-rose-200', label: 'Cancelled' },
  };
  const s = styles[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${s.bg}`}>
      {s.label}
    </span>
  );
}

export function KindBadge({ kind }: { kind: ActivityKind }) {
  const styles: Record<ActivityKind, string> = {
    APPOINTMENT: 'bg-teal-50 text-teal-700',
    SURGERY: 'bg-rose-50 text-rose-700',
    TASK: 'bg-violet-50 text-violet-700',
    ADMIN: 'bg-slate-100 text-slate-700',
    ROUND: 'bg-sky-50 text-sky-700',
  };
  const labels: Record<ActivityKind, string> = {
    APPOINTMENT: 'Visit',
    SURGERY: 'OR / Post-Op',
    TASK: 'Task',
    ADMIN: 'Admin',
    ROUND: 'Huddle',
  };
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${styles[kind]}`}>
      {labels[kind]}
    </span>
  );
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  fullHeight = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  fullHeight?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-slide-up flex w-full max-w-[600px] flex-col rounded-t-3xl bg-white shadow-2xl ${
          fullHeight ? 'h-[92dvh]' : 'max-h-[88dvh]'
        }`}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-slate-300" />
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 pb-3.5 pt-3">
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold text-slate-900">{title}</h3>
            {subtitle && <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-full bg-slate-100 p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="safe-pb flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function PinUnlockModal({
  open,
  onClose,
  expectedPin,
  onSuccess,
  title = 'Enter Security PIN',
  subtitle = 'Enter your 4-digit PIN to reveal financial figures.',
}: {
  open: boolean;
  onClose: () => void;
  expectedPin: string;
  onSuccess: () => void;
  title?: string;
  subtitle?: string;
}) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setDigits('');
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const pushDigit = (d: string) => {
    if (digits.length >= 4) return;
    const next = digits + d;
    setDigits(next);
    setError('');
    if (next.length === 4) {
      if (next === expectedPin) {
        setTimeout(() => onSuccess(), 120);
      } else {
        setError('Incorrect PIN. Try again.');
        setTimeout(() => setDigits(''), 350);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="animate-slide-up w-full max-w-[340px] rounded-3xl bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-teal-400">
          <Lock className="h-5 w-5" />
        </div>
        <h3 className="font-display text-base font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs text-slate-500">{subtitle}</p>

        <div className="my-5 flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full transition-all ${
                digits.length > i
                  ? error
                    ? 'scale-110 bg-rose-500'
                    : 'scale-110 bg-teal-600'
                  : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {error && <p className="mb-3 text-xs font-semibold text-rose-600">{error}</p>}

        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => pushDigit(n)}
              className="h-12 rounded-2xl bg-slate-100 font-display text-lg font-bold text-slate-900 active:scale-95 active:bg-teal-100 cursor-pointer"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-2xl text-xs font-semibold text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => pushDigit('0')}
            className="h-12 rounded-2xl bg-slate-100 font-display text-lg font-bold text-slate-900 active:scale-95 active:bg-teal-100 cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setDigits((p) => p.slice(0, -1))}
            className="h-12 rounded-2xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Delete
          </button>
        </div>

        <p className="mt-4 text-[10px] text-slate-400">
          Demo PIN defaults to <span className="font-mono font-semibold text-slate-600">{expectedPin}</span> (editable in Finance Security)
        </p>
      </div>
    </div>
  );
}

export const mobileInputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20';
