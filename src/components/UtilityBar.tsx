import {
  Check,
  Copy,
  Download,
  Eye,
  FileDown,
  Loader2,
  Printer,
  RotateCcw,
  Share2,
} from 'lucide-react';

interface UtilityBarProps {
  participantCount: number;
  copied: boolean;
  isExporting: boolean;
  isAdmin: boolean;
  onDownloadPdf: () => void;
  onSharePdf: () => void;
  onOpenPreview: () => void;
  onCopyWhatsApp: () => void;
  onPrint: () => void;
  onExportCsv: () => void;
  onOpenResetModal: () => void;
}

export function UtilityBar({
  participantCount,
  copied,
  isExporting,
  isAdmin,
  onDownloadPdf,
  onSharePdf,
  onOpenPreview,
  onCopyWhatsApp,
  onPrint,
  onExportCsv,
  onOpenResetModal,
}: UtilityBarProps) {
  const hasPeople = participantCount > 0;

  return (
    <footer className="no-print space-y-4 rounded-xl border border-[#cfd9d2] bg-white p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0d2419]">
            Exportar e compartilhar lista
          </h2>
          <p className="text-sm text-[#496356]">
            Gere um PDF para celular com total arrecadado, pessoas e status de pagamento.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPreview}
          disabled={!hasPeople || isExporting}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#c6d3cb] bg-[#f7faf8] px-4 py-2 text-sm font-semibold text-[#164b38] transition-colors hover:bg-[#e9f2ed] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          Ver prévia do PDF
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
        <button
          type="button"
          onClick={onDownloadPdf}
          disabled={!hasPeople || isExporting}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#065f46] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#047857] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <FileDown className="h-4 w-4" aria-hidden="true" />
          )}
          Exportar PDF (Celular)
        </button>

        <button
          type="button"
          onClick={onSharePdf}
          disabled={!hasPeople || isExporting}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border-2 border-[#065f46] bg-[#ecfdf5] px-5 py-2.5 text-sm font-bold text-[#065f46] transition-colors hover:bg-[#d1fae5] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isExporting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Share2 className="h-4 w-4" aria-hidden="true" />
          )}
          Compartilhar PDF
        </button>

        <button
          type="button"
          onClick={onCopyWhatsApp}
          disabled={!hasPeople}
          className={`inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45 ${
            copied
              ? 'border-[#047857] bg-[#047857] text-white'
              : 'border-[#c6d3cb] bg-white text-[#1d3b2e] hover:bg-[#f2f6f3]'
          }`}
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              Resumo copiado!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copiar texto (WhatsApp)
            </>
          )}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e2eae5] pt-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportCsv}
            disabled={!hasPeople}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#c6d3cb] bg-white px-4 py-2 text-sm font-semibold text-[#1d3b2e] transition-colors hover:bg-[#f2f6f3] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Baixar planilha (CSV)
          </button>

          <button
            type="button"
            onClick={onPrint}
            disabled={!hasPeople}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#c6d3cb] bg-white px-4 py-2 text-sm font-semibold text-[#1d3b2e] transition-colors hover:bg-[#f2f6f3] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Imprimir
          </button>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenResetModal}
            disabled={!hasPeople}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-[#e3c7c7] bg-white px-4 py-2 text-sm font-semibold text-[#8c2323] transition-colors hover:bg-red-50 whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Zerar ou limpar lista
          </button>
        )}
      </div>
    </footer>
  );
}
