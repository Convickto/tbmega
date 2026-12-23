import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, ClipboardPaste, Minus, Plus, UserPlus } from 'lucide-react';
import type { Participant, PaymentStatus } from '../types/pool';
import { findDuplicateName, formatBRL, parseBulkNames } from '../utils/poolMath';

interface AddParticipantBarProps {
  participants: Participant[];
  quotaValue: number;
  onAddParticipant: (name: string, shares: number, status: PaymentStatus) => void;
  onAddBulkParticipants: (names: string[]) => void;
}

export function AddParticipantBar({
  participants,
  quotaValue,
  onAddParticipant,
  onAddBulkParticipants,
}: AddParticipantBarProps) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [shares, setShares] = useState(1);
  const [status, setStatus] = useState<PaymentStatus>('pending');
  const [errorMsg, setErrorMsg] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState('');

  const commitAdd = (trimmedName: string) => {
    onAddParticipant(trimmedName, shares, status);
    setName('');
    setShares(1);
    setStatus('pending');
    setErrorMsg('');
    setDuplicateWarning(null);
    nameInputRef.current?.focus();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().replace(/\s+/g, ' ');

    if (trimmed.length < 2) {
      setErrorMsg('Digite o nome da pessoa (mínimo de 2 letras).');
      setDuplicateWarning(null);
      nameInputRef.current?.focus();
      return;
    }

    const duplicate = findDuplicateName(participants, trimmed);
    if (duplicate && duplicateWarning !== trimmed) {
      setDuplicateWarning(trimmed);
      setErrorMsg('');
      return;
    }

    commitAdd(trimmed);
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const names = parseBulkNames(bulkText);
    if (names.length === 0) {
      setBulkFeedback('Cole pelo menos um nome válido (um por linha).');
      return;
    }
    onAddBulkParticipants(names);
    setBulkText('');
    setShowBulk(false);
    setBulkFeedback('');
  };

  const previewBulkCount = parseBulkNames(bulkText).length;

  return (
    <section
      aria-label="Adicionar participante"
      className="no-print rounded-xl border border-[#cfd9d2] bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-[#0d2419]">
          Adicionar participante
        </h2>
        <button
          type="button"
          onClick={() => {
            setShowBulk((prev) => !prev);
            setBulkFeedback('');
          }}
          aria-expanded={showBulk}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#c6d3cb] bg-[#f7faf8] px-3.5 py-2 text-sm font-semibold text-[#164b38] transition-colors hover:bg-[#e9f2ed] whitespace-nowrap shrink-0"
        >
          <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
          Colar vários nomes
          {showBulk ? (
            <ChevronUp className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3" noValidate>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto] lg:items-end">
          <div>
            <label
              htmlFor="new-participant-name"
              className="mb-1.5 block text-sm font-semibold text-[#234134]"
            >
              Nome completo ou apelido
            </label>
            <input
              ref={nameInputRef}
              id="new-participant-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errorMsg) setErrorMsg('');
                if (duplicateWarning) setDuplicateWarning(null);
              }}
              placeholder="Ex: Maria Souza"
              maxLength={70}
              autoComplete="off"
              className="min-h-[48px] w-full rounded-lg border border-[#b4c4ba] bg-white px-4 text-base font-medium text-[#0d2419] placeholder:text-[#667d71] focus:border-[#047857] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]/30"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#234134]">
              Cotas ({formatBRL(shares * quotaValue)})
            </span>
            <div className="inline-flex min-h-[48px] w-full items-center justify-between rounded-lg border border-[#b4c4ba] bg-[#f8fbf9] px-1 lg:w-auto">
              <button
                type="button"
                onClick={() => setShares((s) => Math.max(1, s - 1))}
                aria-label="Diminuir número de cotas"
                disabled={shares <= 1}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#0d2419] transition-colors hover:bg-[#e1ebe5] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                aria-label={`Quantidade de cotas: ${shares}`}
                className="font-mono tabular-nums min-w-[2.5rem] text-center text-lg font-bold text-[#0d2419]"
              >
                {shares}
              </span>
              <button
                type="button"
                onClick={() => setShares((s) => Math.min(99, s + 1))}
                aria-label="Aumentar número de cotas"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-[#0d2419] transition-colors hover:bg-[#e1ebe5]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#234134]">
              Situação inicial
            </span>
            <div
              role="group"
              aria-label="Situação inicial do pagamento"
              className="grid min-h-[48px] grid-cols-2 rounded-lg border border-[#b4c4ba] bg-[#f1f5f2] p-1"
            >
              <button
                type="button"
                onClick={() => setStatus('pending')}
                aria-pressed={status === 'pending'}
                className={`rounded-md px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  status === 'pending'
                    ? 'bg-[#d97706] text-white'
                    : 'text-[#3a5447] hover:text-[#0d2419]'
                }`}
              >
                Pendente
              </button>
              <button
                type="button"
                onClick={() => setStatus('paid')}
                aria-pressed={status === 'paid'}
                className={`rounded-md px-3.5 py-2 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
                  status === 'paid'
                    ? 'bg-[#047857] text-white'
                    : 'text-[#3a5447] hover:text-[#0d2419]'
                }`}
              >
                Já pagou
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#065f46] px-6 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#047857] whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-5 w-5" aria-hidden="true" />
            Adicionar
          </button>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-800"
          >
            {errorMsg}
          </p>
        )}

        {duplicateWarning && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <p className="font-semibold">
              “{duplicateWarning}” já está na lista. Se for outra pessoa, coloque o sobrenome para não confundir.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => commitAdd(duplicateWarning)}
                className="min-h-[38px] rounded-md bg-amber-700 px-3.5 py-1.5 text-sm font-bold text-white transition-colors hover:bg-amber-800 whitespace-nowrap shrink-0"
              >
                Adicionar mesmo assim
              </button>
              <button
                type="button"
                onClick={() => {
                  setDuplicateWarning(null);
                  nameInputRef.current?.focus();
                }}
                className="min-h-[38px] rounded-md border border-amber-400 bg-white px-3.5 py-1.5 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                Corrigir nome
              </button>
            </div>
          </div>
        )}
      </form>

      {showBulk && (
        <form
          onSubmit={handleBulkSubmit}
          className="mt-5 border-t border-[#dce4df] pt-5"
        >
          <label
            htmlFor="bulk-names-textarea"
            className="mb-1.5 block text-sm font-bold text-[#144332]"
          >
            Cole a lista do WhatsApp (um nome por linha)
          </label>
          <p className="mb-2 text-sm text-[#496356]">
            Números e traços no início (como “1. João” ou “- Maria”) são limpos automaticamente.
          </p>
          <textarea
            id="bulk-names-textarea"
            value={bulkText}
            onChange={(e) => {
              setBulkText(e.target.value);
              if (bulkFeedback) setBulkFeedback('');
            }}
            rows={4}
            placeholder={'1. Lucas Martins\n2. Beatriz Rocha\n- Gustavo Pereira'}
            className="w-full rounded-lg border border-[#b4c4ba] bg-[#f9fbfa] p-3.5 text-base text-[#0d2419] placeholder:text-[#667d71] focus:border-[#047857] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]/30"
          />
          {bulkFeedback && (
            <p role="alert" className="mt-2 text-sm font-semibold text-red-700">
              {bulkFeedback}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowBulk(false);
                setBulkFeedback('');
              }}
              className="min-h-[42px] rounded-lg border border-[#c6d3cb] bg-white px-4 py-2 text-sm font-semibold text-[#234134] transition-colors hover:bg-[#f2f6f3] whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-lg bg-[#065f46] px-5 py-2 text-sm font-bold text-white transition-colors hover:bg-[#047857] whitespace-nowrap shrink-0"
            >
              {previewBulkCount > 0
                ? `Adicionar ${previewBulkCount} ${previewBulkCount === 1 ? 'nome' : 'nomes'}`
                : 'Adicionar lista'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
