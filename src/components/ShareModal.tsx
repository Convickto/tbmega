import { useEffect, useRef } from 'react';
import { Check, Copy, FileDown, Mail, MessageCircle, Send, X } from 'lucide-react';
import { triggerBlobDownload } from '../utils/exportReport';

interface ShareModalProps {
  open: boolean;
  title: string;
  shareText: string;
  pdfFile: File | null;
  copied: boolean;
  onCopyText: () => void;
  onClose: () => void;
}

export function ShareModal({
  open,
  title,
  shareText,
  pdfFile,
  copied,
  onCopyText,
  onClose,
}: ShareModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const encodedText = encodeURIComponent(shareText);
  const encodedTitle = encodeURIComponent(title);
  const whatsappUrl = `https://wa.me/?text=${encodedText}`;
  const telegramUrl = `https://t.me/share/url?text=${encodedText}`;
  const mailUrl = `mailto:?subject=${encodedTitle}&body=${encodedText}`;

  const handleDownloadAgain = () => {
    if (!pdfFile) return;
    triggerBlobDownload(pdfFile, pdfFile.name);
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#062117]/65 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        className="w-full max-w-md rounded-2xl border border-[#cfd9d2] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="share-modal-title"
              className="font-display text-xl font-bold text-[#0d2419]"
            >
              Enviar PDF nas redes
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#3e594c]">
              O PDF já foi baixado no seu aparelho. Escolha onde quer enviar e anexe o arquivo{' '}
              <strong className="font-semibold text-[#0d2419]">
                {pdfFile?.name ?? 'do bolão'}
              </strong>
              .
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar opções de envio"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#496356] hover:bg-[#edf2ef]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl bg-[#047857] px-4 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#065f46]"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            Abrir no WhatsApp
          </a>

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#b7dccb] bg-[#ecfdf5] px-4 py-2.5 text-base font-bold text-[#065f46] transition-colors hover:bg-[#d1fae5]"
          >
            <Send className="h-5 w-5" aria-hidden="true" />
            Abrir no Telegram
          </a>

          <a
            href={mailUrl}
            className="inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-xl border border-[#c6d3cb] bg-white px-4 py-2.5 text-base font-semibold text-[#1d3b2e] transition-colors hover:bg-[#f2f6f3]"
          >
            <Mail className="h-5 w-5" aria-hidden="true" />
            Enviar por E-mail
          </a>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#e2eae5] pt-4">
          <button
            type="button"
            onClick={onCopyText}
            className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap ${
              copied
                ? 'border-[#047857] bg-[#047857] text-white'
                : 'border-[#c6d3cb] bg-[#f7faf8] text-[#1d3b2e] hover:bg-[#eaf1ed]'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                Texto copiado!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copiar resumo
              </>
            )}
          </button>

          {pdfFile && (
            <button
              type="button"
              onClick={handleDownloadAgain}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#c6d3cb] bg-white px-3.5 py-2 text-sm font-semibold text-[#1d3b2e] transition-colors hover:bg-[#f2f6f3] whitespace-nowrap"
            >
              <FileDown className="h-4 w-4" aria-hidden="true" />
              Baixar PDF de novo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
