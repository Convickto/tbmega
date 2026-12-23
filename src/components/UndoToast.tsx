import { RotateCcw, X } from 'lucide-react';

interface UndoToastProps {
  message: string;
  onUndo?: () => void;
  onDismiss: () => void;
}

export function UndoToast({ message, onUndo, onDismiss }: UndoToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#0a2f23] px-4 py-3 text-white shadow-xl"
    >
      <p className="text-sm font-semibold text-white sm:text-base">{message}</p>
      <div className="flex shrink-0 items-center gap-2">
        {onUndo && (
          <button
            type="button"
            onClick={onUndo}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#eab308] px-3.5 py-1.5 text-sm font-bold text-[#0d2419] transition-colors hover:bg-[#facc15] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Desfazer
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fechar aviso"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-emerald-100 hover:bg-white/10"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
