import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  participantCount: number;
  onClose: () => void;
  onResetStatuses: () => void;
  onClearAll: () => void;
}

export function ConfirmModal({
  open,
  participantCount,
  onClose,
  onResetStatuses,
  onClearAll,
}: ConfirmModalProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#062117]/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
        className="w-full max-w-lg rounded-2xl border border-[#cfd9d2] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#b45309]" aria-hidden="true" />
            <div>
              <h2
                id="reset-modal-title"
                className="font-display text-xl font-bold text-[#0d2419]"
              >
                O que você deseja fazer?
              </h2>
              <p className="mt-1.5 text-base leading-relaxed text-[#3e594c]">
                Escolha uma opção abaixo. Para evitar acidentes, nenhuma alteração acontece sem você confirmar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#496356] hover:bg-[#edf2ef]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={() => {
              onResetStatuses();
              onClose();
            }}
            className="w-full rounded-xl border border-[#f0cf88] bg-[#fffbeb] px-4 py-3.5 text-left transition-colors hover:bg-[#fef3c7]"
          >
            <span className="block text-base font-bold text-[#78350f]">
              Manter nomes e voltar todos para PENDENTE
            </span>
            <span className="mt-0.5 block text-sm text-[#92400e]">
              Ideal para reaproveitar os {participantCount} nomes no próximo bolão.
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClearAll();
              onClose();
            }}
            className="w-full rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-left transition-colors hover:bg-red-100"
          >
            <span className="block text-base font-bold text-red-900">
              Apagar toda a lista ({participantCount}{' '}
              {participantCount === 1 ? 'participante' : 'participantes'})
            </span>
            <span className="mt-0.5 block text-sm text-red-700">
              Começa uma lista completamente em branco.
            </span>
          </button>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg border border-[#c6d3cb] bg-white px-5 py-2 text-sm font-bold text-[#0d2419] transition-colors hover:bg-[#f2f6f3]"
          >
            Cancelar e voltar
          </button>
        </div>
      </div>
    </div>
  );
}
