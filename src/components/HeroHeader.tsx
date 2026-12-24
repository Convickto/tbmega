import { useEffect, useState } from 'react';
import { Check, Lock, LogOut, Pencil, ShieldCheck } from 'lucide-react';
import type { PoolConfig } from '../types/pool';
import { formatBRL, formatQuotaInput, parseBRLInput } from '../utils/poolMath';
import bannerImage from '../assets/images/mega_virada_banner_1797954716241.jpg';

interface HeroHeaderProps {
  config: PoolConfig;
  isAdmin: boolean;
  authReady: boolean;
  hasSignedInUser: boolean;
  adminEmail: string | null;
  liveStatus: 'loading' | 'live' | 'error';
  onUpdateTitle: (title: string) => void;
  onUpdateQuota: (quotaValue: number) => void;
  onOpenAdminModal: () => void;
  onSignOut: () => void;
}

const BANNER_SRC = bannerImage;

export function HeroHeader({
  config,
  isAdmin,
  authReady,
  hasSignedInUser,
  adminEmail,
  liveStatus,
  onUpdateTitle,
  onUpdateQuota,
  onOpenAdminModal,
  onSignOut,
}: HeroHeaderProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(config.title);
  const [quotaDraft, setQuotaDraft] = useState(formatQuotaInput(config.quotaValue));
  const [quotaError, setQuotaError] = useState('');

  useEffect(() => {
    if (!editingTitle) {
      setTitleDraft(config.title);
    }
  }, [config.title, editingTitle]);

  useEffect(() => {
    setQuotaDraft(formatQuotaInput(config.quotaValue));
  }, [config.quotaValue]);

  const handleSaveTitle = () => {
    if (!isAdmin) {
      setEditingTitle(false);
      return;
    }
    const cleaned = titleDraft.trim().replace(/\s+/g, ' ');
    if (cleaned.length >= 2 && cleaned !== config.title) {
      onUpdateTitle(cleaned);
    } else {
      setTitleDraft(config.title);
    }
    setEditingTitle(false);
  };

  const handleQuotaChange = (value: string) => {
    setQuotaDraft(value);
    const parsed = parseBRLInput(value);
    if (parsed !== null) {
      setQuotaError('');
    } else if (value.trim() === '') {
      setQuotaError('Digite o valor da cota (ex: 25,00).');
    } else {
      setQuotaError('Use apenas números maiores que zero (ex: 25,00).');
    }
  };

  const commitQuota = () => {
    if (!isAdmin) return;
    const parsed = parseBRLInput(quotaDraft);
    if (parsed !== null) {
      setQuotaDraft(formatQuotaInput(parsed));
      setQuotaError('');
      if (Math.abs(parsed - config.quotaValue) >= 0.005) {
        onUpdateQuota(parsed);
      }
    } else {
      setQuotaDraft(formatQuotaInput(config.quotaValue));
      setQuotaError('');
    }
  };

  const modeLabel =
    liveStatus === 'error'
      ? 'Reconectando…'
      : liveStatus === 'loading'
      ? 'Sincronizando…'
      : 'Atualizado em tempo real';

  return (
    <header className="relative overflow-hidden rounded-2xl border border-[#0b4634] bg-[#044734] text-white print-flat">
      {!imageFailed && (
        <img
          src={BANNER_SRC}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className="no-print pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-90"
        />
      )}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none absolute inset-0 bg-gradient-to-r from-[#033b2b]/95 via-[#044734]/85 to-[#044734]/35"
      />

      <div className="relative z-10 flex flex-col gap-5 px-6 py-6 sm:px-8 sm:py-7">
        {/* Top bar: event info + Admin login/logout */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-[#f5d87e]">
            <span>Sorteio de 31 de dezembro</span>
            <span aria-hidden="true">·</span>
            <span>Edição {config.drawYear}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="w-full text-emerald-100/90 sm:w-auto">{modeLabel}</span>
          </div>

          {authReady && (
            <div className="no-print flex items-center gap-2">
              {isAdmin ? (
                <>
                  <span
                    title={adminEmail ?? 'Administrador conectado'}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-300/45 bg-amber-400/20 px-3 py-1 text-xs font-bold text-[#fef08a] whitespace-nowrap"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Modo Admin
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Sair
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenAdminModal}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3.5 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  {hasSignedInUser ? 'Conta sem permissão' : 'Área do Admin'}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            {isAdmin && editingTitle ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveTitle();
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <label htmlFor="pool-title-input" className="sr-only">
                  Nome do bolão
                </label>
                <input
                  id="pool-title-input"
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={handleSaveTitle}
                  autoFocus
                  maxLength={60}
                  className="font-display min-h-[46px] w-full max-w-xl rounded-lg border border-amber-300/70 bg-white px-3.5 py-2 text-2xl font-bold text-[#0d2419] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:text-3xl"
                />
                <button
                  type="submit"
                  aria-label="Salvar nome do bolão"
                  className="inline-flex min-h-[46px] items-center gap-1.5 rounded-lg bg-[#eab308] px-4 py-2 text-sm font-bold text-[#0d2419] transition-colors hover:bg-[#facc15] whitespace-nowrap shrink-0"
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Salvar
                </button>
              </form>
            ) : (
              <div className="flex items-start gap-3">
                <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {config.title}
                </h1>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setEditingTitle(true)}
                    aria-label="Editar nome do bolão"
                    title="Clique para editar o nome do bolão"
                    className="no-print mt-1 inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-emerald-50 transition-colors hover:bg-white/20"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            <p className="max-w-2xl text-base leading-relaxed text-emerald-50/90">
              {isAdmin ? (
                <>
                  Cadastre os participantes, defina o valor da cota e clique em{' '}
                  <strong className="font-semibold text-white">Pendente</strong> ou{' '}
                  <strong className="font-semibold text-white">Pago</strong> para atualizar a lista de todos automaticamente.
                </>
              ) : (
                <>
                  Acompanhe em tempo real quem já pagou e o total arrecadado do bolão.{' '}
                  <span className="text-emerald-100/85">Visualização pública — apenas o administrador pode editar.</span>
                </>
              )}
            </p>
          </div>

          <div className="shrink-0 rounded-xl border border-white/20 bg-white/95 p-4 text-[#0d2419] sm:min-w-[270px] sm:p-5 print-flat">
            {isAdmin ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitQuota();
                }}
              >
                <label
                  htmlFor="quota-value-input"
                  className="block text-sm font-bold text-[#144332]"
                >
                  Valor unitário de cada cota
                </label>
                <div className="mt-2 flex items-center rounded-lg border-2 border-[#0f684c] bg-white px-3 transition-shadow focus-within:ring-2 focus-within:ring-amber-400">
                  <span className="text-lg font-bold text-[#0f684c]" aria-hidden="true">
                    R$
                  </span>
                  <input
                    id="quota-value-input"
                    type="text"
                    inputMode="decimal"
                    value={quotaDraft}
                    onChange={(e) => handleQuotaChange(e.target.value)}
                    onBlur={commitQuota}
                    placeholder="20,00"
                    aria-describedby="quota-help-text"
                    className="font-display tabular-nums min-h-[48px] w-full bg-transparent px-2 text-2xl font-bold text-[#0d2419] focus:outline-none"
                  />
                </div>
                {quotaError ? (
                  <p
                    id="quota-help-text"
                    role="alert"
                    className="mt-2 text-sm font-semibold text-red-700"
                  >
                    {quotaError}
                  </p>
                ) : (
                  <p id="quota-help-text" className="mt-2 text-sm text-[#355446]">
                    Valor salvo:{' '}
                    <strong className="tabular-nums text-[#0d2419]">
                      {formatBRL(config.quotaValue)}
                    </strong>{' '}
                    por cota (salva ao sair do campo)
                  </p>
                )}
              </form>
            ) : (
              <div>
                <p className="text-sm font-bold text-[#144332]">
                  Valor unitário de cada cota
                </p>
                <p className="font-display tabular-nums mt-1.5 text-3xl font-bold tracking-tight text-[#0d2419]">
                  {formatBRL(config.quotaValue)}
                </p>
                <p className="mt-1 text-sm text-[#355446]">
                  Valor oficial por participação
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
