import { useEffect, useState } from 'react';
import { FileDown, Loader2, Share2, X } from 'lucide-react';
import type { Participant, PoolConfig } from '../types/pool';
import { generateReportDataUrl } from '../utils/exportReport';

interface ExportPreviewModalProps {
  open: boolean;
  config: PoolConfig;
  participants: Participant[];
  isExporting: boolean;
  onClose: () => void;
  onDownloadPdf: () => void;
  onSharePdf: () => void;
}

export function ExportPreviewModal({
  open,
  config,
  participants,
  isExporting,
  onClose,
  onDownloadPdf,
  onSharePdf,
}: ExportPreviewModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      setPreviewUrl(null);
      setError('');
      return;
    }

    let cancelled = false;
    setPreviewUrl(null);
    setError('');

    generateReportDataUrl(config, participants)
      .then((url) => {
        if (!cancelled) setPreviewUrl(url);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Não foi possível montar a prévia do PDF neste navegador.');
        }
      });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, config, participants, onClose]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#062117]/65 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-preview-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[#cfd9d2] bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#dce4df] px-5 py-4">
          <div>
            <h2
              id="export-preview-title"
              className="font-display text-xl font-bold text-[#0d2419]"
            >
              Prévia do PDF para celular
            </h2>
            <p className="mt-0.5 text-sm text-[#496356]">
              Mostra o total arrecadado, quantidade de pessoas e o status de cada um.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar prévia"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#496356] hover:bg-[#edf2ef]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#e7ede9] p-4 sm:p-5">
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm font-semibold text-red-800">
              {error}
            </div>
          ) : !previewUrl ? (
            <div className="flex flex-col items-center justify-center gap-3 py-20 text-[#355446]">
              <Loader2 className="h-7 w-7 animate-spin text-[#065f46]" aria-hidden="true" />
              <p className="text-sm font-semibold">Gerando prévia…</p>
            </div>
          ) : (
            <img
              src={previewUrl}
              alt={`Prévia da lista do ${config.title} com ${participants.length} participantes`}
              className="mx-auto w-full max-w-[440px] rounded-xl border border-[#cbd7cf] shadow-md"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#dce4df] bg-white px-5 py-4">
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isExporting || Boolean(error)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#065f46] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap sm:flex-initial"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            Baixar PDF (Celular)
          </button>
          <button
            type="button"
            onClick={onSharePdf}
            disabled={isExporting || Boolean(error)}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border-2 border-[#065f46] bg-[#ecfdf5] px-4 py-2 text-sm font-bold text-[#065f46] transition-colors hover:bg-[#d1fae5] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap sm:flex-initial"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Compartilhar PDF
          </button>
        </div>
      </div>
    </div>
  );
}
