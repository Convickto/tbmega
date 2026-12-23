import { CheckCircle2 } from 'lucide-react';
import type { PoolSummary } from '../types/pool';
import { formatBRL } from '../utils/poolMath';

interface SummaryStripProps {
  summary: PoolSummary;
}

export function SummaryStrip({ summary }: SummaryStripProps) {
  const paidPeopleText =
    summary.participantCount === 0
      ? 'Nenhum participante ainda'
      : `${summary.paidCount} de ${summary.participantCount} ${summary.participantCount === 1 ? 'pagou' : 'pagaram'}`;

  const pendingPeopleText =
    summary.pendingCount === 0
      ? summary.participantCount > 0
        ? 'Ninguém pendente'
        : 'Aguardando lista'
      : `${summary.pendingCount} ${summary.pendingCount === 1 ? 'pessoa pendente' : 'pessoas pendentes'}`;

  const totalSharesText =
    summary.totalShares === 1 ? '1 cota no total' : `${summary.totalShares} cotas no total`;

  return (
    <section aria-label="Resumo financeiro do bolão" className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[#b7dccb] bg-[#ecfdf5] p-3.5 sm:p-5 print-flat">
          <p className="text-xs font-semibold text-[#065f46] sm:text-sm">Total arrecadado</p>
          <p
            data-testid="summary-paid-amount"
            className="font-display tabular-nums mt-1 text-2xl font-bold tracking-tight text-[#064e3b] sm:mt-1.5 sm:text-3xl"
          >
            {formatBRL(summary.paidAmount)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#0f5e45] sm:mt-1.5 sm:text-sm">{paidPeopleText}</p>
        </div>

        <div className="rounded-xl border border-[#f2d699] bg-[#fffbeb] p-3.5 sm:p-5 print-flat">
          <p className="text-xs font-semibold text-[#92400e] sm:text-sm">Falta receber</p>
          <p
            data-testid="summary-pending-amount"
            className="font-display tabular-nums mt-1 text-2xl font-bold tracking-tight text-[#78350f] sm:mt-1.5 sm:text-3xl"
          >
            {formatBRL(summary.pendingAmount)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#92400e] sm:mt-1.5 sm:text-sm">{pendingPeopleText}</p>
        </div>

        <div className="rounded-xl border border-[#d4ddd7] bg-white p-3.5 sm:p-5 print-flat">
          <p className="text-xs font-semibold text-[#334f41] sm:text-sm">Previsão total</p>
          <p
            data-testid="summary-total-amount"
            className="font-display tabular-nums mt-1 text-2xl font-bold tracking-tight text-[#0d2419] sm:mt-1.5 sm:text-3xl"
          >
            {formatBRL(summary.totalAmount)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#476355] sm:mt-1.5 sm:text-sm">{totalSharesText}</p>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[#d4ddd7] bg-white p-3.5 sm:p-5 print-flat">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold text-[#334f41] sm:text-sm">Andamento</p>
              <p className="font-display tabular-nums text-xl font-bold text-[#065f46] sm:text-2xl">
                {summary.progressPercent}%
              </p>
            </div>
            <div
              role="progressbar"
              aria-valuenow={summary.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Percentual de cotas pagas"
              className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-[#e3eae5] sm:mt-3 sm:h-3.5"
            >
              <div
                style={{ width: `${summary.progressPercent}%` }}
                className="h-full rounded-full bg-[#059669] transition-[width] duration-300"
              />
            </div>
          </div>
          <p className="mt-2.5 text-xs font-medium text-[#476355] sm:mt-3 sm:text-sm">
            {summary.paidShares} de {summary.totalShares}{' '}
            {summary.totalShares === 1 ? 'cota paga' : 'cotas pagas'}
          </p>
        </div>
      </div>

      {summary.allPaid && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-[#059669] bg-[#065f46] px-5 py-4 text-white"
        >
          <CheckCircle2 className="h-6 w-6 shrink-0 text-[#facc15]" aria-hidden="true" />
          <p className="text-base font-semibold">
            Tudo pago! O bolão está 100% fechado com{' '}
            <span className="tabular-nums text-[#fde047]">
              {formatBRL(summary.paidAmount)}
            </span>{' '}
            arrecadados. Boa sorte na Mega da Virada!
          </p>
        </div>
      )}
    </section>
  );
}
