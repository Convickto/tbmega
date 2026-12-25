import { useState } from 'react';
import {
  Check,
  Clock,
  Loader2,
  Minus,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { FilterMode, Participant, SortMode } from '../types/pool';
import { formatBRL } from '../utils/poolMath';

interface ParticipantTableProps {
  participants: Participant[];
  visibleParticipants: Participant[];
  quotaValue: number;
  filter: FilterMode;
  searchQuery: string;
  sortMode: SortMode;
  paidCount: number;
  pendingCount: number;
  isAdmin: boolean;
  isLoading: boolean;
  isSeeding: boolean;
  onFilterChange: (mode: FilterMode) => void;
  onSearchChange: (query: string) => void;
  onSortChange: (mode: SortMode) => void;
  onToggleStatus: (id: string) => void;
  onUpdateShares: (id: string, delta: number) => void;
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string) => void;
  onSeedInitialList: () => void;
}

export function ParticipantTable({
  participants,
  visibleParticipants,
  quotaValue,
  filter,
  searchQuery,
  sortMode,
  paidCount,
  pendingCount,
  isAdmin,
  isLoading,
  isSeeding,
  onFilterChange,
  onSearchChange,
  onSortChange,
  onToggleStatus,
  onUpdateShares,
  onRename,
  onDelete,
  onSeedInitialList,
}: ParticipantTableProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const startEditing = (person: Participant) => {
    if (!isAdmin) return;
    setEditingId(person.id);
    setEditDraft(person.name);
  };

  const commitEditing = (id: string) => {
    if (!isAdmin) {
      setEditingId(null);
      return;
    }
    const cleaned = editDraft.trim().replace(/\s+/g, ' ');
    if (cleaned.length >= 2) {
      onRename(id, cleaned);
    }
    setEditingId(null);
    setEditDraft('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditDraft('');
  };

  return (
    <section
      aria-label="Checklist de participantes"
      className="overflow-hidden rounded-xl border border-[#cfd9d2] bg-white print-flat"
    >
      <div className="no-print flex flex-col gap-3 border-b border-[#dce4df] bg-[#f8fbf9] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filtrar por situação de pagamento"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-[#ced9d2] bg-[#edf2ef] p-1"
        >
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            aria-pressed={filter === 'all'}
            className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              filter === 'all'
                ? 'bg-white text-[#0d2419] shadow-xs'
                : 'text-[#3e594c] hover:text-[#0d2419]'
            }`}
          >
            Todos ({participants.length})
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('pending')}
            aria-pressed={filter === 'pending'}
            className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              filter === 'pending'
                ? 'bg-[#d97706] text-white'
                : 'text-[#7c4a0d] hover:text-[#5c3608]'
            }`}
          >
            Pendentes ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => onFilterChange('paid')}
            aria-pressed={filter === 'paid'}
            className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-sm font-bold transition-colors whitespace-nowrap shrink-0 ${
              filter === 'paid'
                ? 'bg-[#047857] text-white'
                : 'text-[#0b5840] hover:text-[#064e3b]'
            }`}
          >
            Pagos ({paidCount})
          </button>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#546e61]"
              aria-hidden="true"
            />
            <label htmlFor="search-participant" className="sr-only">
              Buscar participante pelo nome
            </label>
            <input
              id="search-participant"
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar nome..."
              className="min-h-[42px] w-full rounded-lg border border-[#b9c9bf] bg-white pl-9 pr-9 text-sm font-medium text-[#0d2419] placeholder:text-[#667d71] focus:border-[#047857] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]/30"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Limpar busca"
                className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#496356] hover:bg-[#e5eee8]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-mode" className="text-sm font-semibold text-[#3a5447] whitespace-nowrap">
              Ordem:
            </label>
            <select
              id="sort-mode"
              value={sortMode}
              onChange={(e) => onSortChange(e.target.value as SortMode)}
              className="min-h-[42px] rounded-lg border border-[#b9c9bf] bg-white px-3 text-sm font-semibold text-[#0d2419] focus:border-[#047857] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]/30"
            >
              <option value="name">Alfabética (A-Z)</option>
              <option value="order">Da lista</option>
              <option value="pending-first">Pendentes primeiro</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-[#355446]">
          <Loader2 className="h-7 w-7 animate-spin text-[#065f46]" aria-hidden="true" />
          <p className="text-base font-semibold">Carregando lista atualizada…</p>
        </div>
      ) : participants.length === 0 ? (
        <div className="px-6 py-16 text-center">
          <p className="font-display text-xl font-bold text-[#0d2419]">
            A lista ainda está vazia
          </p>
          {isAdmin ? (
            <>
              <p className="mx-auto mt-2 max-w-md text-base text-[#496356]">
                Use o campo acima para cadastrar participantes ou importe de uma vez os 41 nomes já pagos.
              </p>
              <button
                type="button"
                onClick={onSeedInitialList}
                disabled={isSeeding}
                className="mt-5 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#065f46] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
              >
                {isSeeding ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                )}
                Importar lista inicial (41 pagos)
              </button>
            </>
          ) : (
            <p className="mx-auto mt-2 max-w-md text-base text-[#496356]">
              Assim que o administrador publicar a lista do bolão, os nomes aparecerão aqui automaticamente.
            </p>
          )}
        </div>
      ) : visibleParticipants.length === 0 ? (
        <div className="px-6 py-14 text-center">
          <p className="font-display text-lg font-bold text-[#0d2419]">
            Ninguém encontrado com esse filtro
          </p>
          <p className="mt-1.5 text-base text-[#496356]">
            Limpe a busca ou mude para <strong className="font-semibold">Todos</strong> para ver a lista completa.
          </p>
          <button
            type="button"
            onClick={() => {
              onFilterChange('all');
              onSearchChange('');
            }}
            className="mt-4 min-h-[42px] rounded-lg border border-[#065f46] bg-white px-4 py-2 text-sm font-bold text-[#065f46] transition-colors hover:bg-[#ecfdf5]"
          >
            Mostrar todos ({participants.length})
          </button>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[#dce4df] bg-[#f4f7f5] text-sm font-bold text-[#2b493c]">
                  <th scope="col" className="w-14 px-5 py-3.5 text-center">
                    #
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Participante
                  </th>
                  <th scope="col" className="w-36 px-4 py-3.5 text-center">
                    Cotas
                  </th>
                  <th scope="col" className="w-36 px-4 py-3.5 text-right">
                    Valor
                  </th>
                  <th scope="col" className="w-52 px-4 py-3.5 text-center">
                    {isAdmin ? 'Status (clique p/ mudar)' : 'Status'}
                  </th>
                  {isAdmin && (
                    <th scope="col" className="no-print w-24 px-5 py-3.5 text-right">
                      Excluir
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4ebe6]">
                {visibleParticipants.map((person, index) => {
                  const isPaid = person.status === 'paid';
                  const isEditing = isAdmin && editingId === person.id;
                  const amount = person.shares * quotaValue;

                  return (
                    <tr
                      key={person.id}
                      data-testid="participant-row"
                      className={`transition-colors ${
                        isPaid
                          ? 'bg-[#f6fcf9] hover:bg-[#edf8f2]'
                          : 'bg-white hover:bg-[#fffdf5]'
                      }`}
                    >
                      <td className="font-mono tabular-nums px-5 py-3.5 text-center text-sm font-semibold text-[#557063]">
                        {index + 1}
                      </td>

                      <td className="px-4 py-3.5">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitEditing(person.id);
                            }}
                            className="flex items-center gap-2"
                          >
                            <label htmlFor={`edit-name-${person.id}`} className="sr-only">
                              Editar nome de {person.name}
                            </label>
                            <input
                              id={`edit-name-${person.id}`}
                              type="text"
                              value={editDraft}
                              onChange={(e) => setEditDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') cancelEditing();
                              }}
                              autoFocus
                              maxLength={60}
                              className="min-h-[40px] w-full max-w-sm rounded-lg border-2 border-[#047857] bg-white px-3 text-base font-semibold text-[#0d2419] focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Salvar novo nome"
                              className="min-h-[40px] rounded-lg bg-[#065f46] px-3 text-sm font-bold text-white hover:bg-[#047857] whitespace-nowrap shrink-0"
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditing}
                              aria-label="Cancelar edição"
                              className="min-h-[40px] rounded-lg border border-[#c6d3cb] bg-white px-3 text-sm font-semibold text-[#2b493c] hover:bg-[#f2f6f3] whitespace-nowrap shrink-0"
                            >
                              Cancelar
                            </button>
                          </form>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[17px] font-semibold ${
                                isPaid ? 'text-[#0a3827]' : 'text-[#0d2419]'
                              }`}
                            >
                              {person.name}
                            </span>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => startEditing(person)}
                                aria-label={`Editar nome de ${person.name}`}
                                title="Editar nome"
                                className="no-print inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#587366] transition-colors hover:bg-[#e1ebe5] hover:text-[#0d2419]"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-1.5">
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onUpdateShares(person.id, -1)}
                              disabled={person.shares <= 1}
                              aria-label={`Remover 1 cota de ${person.name}`}
                              className="no-print inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#c6d3cb] bg-white text-[#1d3b2e] transition-colors hover:bg-[#eaf1ed] disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                          <span className="font-mono tabular-nums min-w-[2rem] text-center text-base font-bold text-[#0d2419]">
                            {person.shares}
                          </span>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => onUpdateShares(person.id, 1)}
                              aria-label={`Adicionar 1 cota para ${person.name}`}
                              className="no-print inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#c6d3cb] bg-white text-[#1d3b2e] transition-colors hover:bg-[#eaf1ed]"
                            >
                              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="tabular-nums px-4 py-3.5 text-right text-[17px] font-bold text-[#0d2419] whitespace-nowrap">
                        {formatBRL(amount)}
                      </td>

                      <td className="px-4 py-3.5 text-center">
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => onToggleStatus(person.id)}
                            aria-pressed={isPaid}
                            aria-label={
                              isPaid
                                ? `${person.name} está pago. Clique para voltar para pendente`
                                : `${person.name} está pendente. Clique para marcar como pago`
                            }
                            className={`inline-flex min-h-[44px] w-full max-w-[168px] items-center justify-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-bold tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                              isPaid
                                ? 'border-[#047857] bg-[#047857] text-white hover:bg-[#065f46]'
                                : 'border-[#d97706] bg-[#fffbeb] text-[#92400e] hover:bg-[#fef3c7]'
                            }`}
                          >
                            {isPaid ? (
                              <>
                                <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                                PAGO
                              </>
                            ) : (
                              <>
                                <Clock className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                                PENDENTE
                              </>
                            )}
                          </button>
                        ) : (
                          <span
                            className={`inline-flex min-h-[40px] w-full max-w-[156px] items-center justify-center gap-2 rounded-lg border-2 px-4 py-1.5 text-sm font-bold tracking-wide whitespace-nowrap ${
                              isPaid
                                ? 'border-[#047857] bg-[#047857] text-white'
                                : 'border-[#d97706] bg-[#fffbeb] text-[#92400e]'
                            }`}
                          >
                            {isPaid ? (
                              <>
                                <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                                PAGO
                              </>
                            ) : (
                              <>
                                <Clock className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                                PENDENTE
                              </>
                            )}
                          </span>
                        )}
                      </td>

                      {isAdmin && (
                        <td className="no-print px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onDelete(person.id)}
                            aria-label={`Excluir ${person.name}`}
                            title={`Excluir ${person.name}`}
                            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-transparent text-[#6f5a5a] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List (zero horizontal overflow) */}
          <ul className="divide-y divide-[#dce4df] md:hidden">
            {visibleParticipants.map((person, index) => {
              const isPaid = person.status === 'paid';
              const isEditing = isAdmin && editingId === person.id;
              const amount = person.shares * quotaValue;

              return (
                <li
                  key={person.id}
                  className={`space-y-3 p-4 ${isPaid ? 'bg-[#f6fcf9]' : 'bg-white'}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitEditing(person.id);
                          }}
                          className="space-y-2"
                        >
                          <label htmlFor={`edit-name-mobile-${person.id}`} className="sr-only">
                            Editar nome de {person.name}
                          </label>
                          <input
                            id={`edit-name-mobile-${person.id}`}
                            type="text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            autoFocus
                            maxLength={60}
                            className="min-h-[44px] w-full rounded-lg border-2 border-[#047857] bg-white px-3 text-base font-semibold text-[#0d2419]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              className="min-h-[40px] flex-1 rounded-lg bg-[#065f46] px-3 text-sm font-bold text-white"
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              onClick={cancelEditing}
                              className="min-h-[40px] rounded-lg border border-[#c6d3cb] bg-white px-3 text-sm font-semibold text-[#2b493c]"
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono tabular-nums text-sm font-semibold text-[#557063]">
                            {index + 1}.
                          </span>
                          <span className="text-lg font-bold text-[#0d2419]">
                            {person.name}
                          </span>
                        </div>
                      )}
                      {!isEditing && (
                        <p className="tabular-nums mt-1 text-base font-bold text-[#144332]">
                          {formatBRL(amount)}
                          <span className="ml-1.5 text-sm font-medium text-[#557063]">
                            · {person.shares} {person.shares === 1 ? 'cota' : 'cotas'}
                          </span>
                        </p>
                      )}
                    </div>

                    {isAdmin && !isEditing && (
                      <div className="no-print flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditing(person)}
                          aria-label={`Editar nome de ${person.name}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#d4ddd7] bg-white text-[#355446]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(person.id)}
                          aria-label={`Excluir ${person.name}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#e5d2d2] bg-white text-red-700"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}

                    {!isAdmin && (
                      <span
                        className={`inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-1 text-xs font-bold tracking-wide whitespace-nowrap ${
                          isPaid
                            ? 'border-[#047857] bg-[#047857] text-white'
                            : 'border-[#d97706] bg-[#fffbeb] text-[#92400e]'
                        }`}
                      >
                        {isPaid ? (
                          <>
                            <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                            PAGO
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                            PENDENTE
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2.5">
                      <div className="no-print inline-flex min-h-[44px] items-center rounded-lg border border-[#c6d3cb] bg-[#f8fbf9] px-1">
                        <button
                          type="button"
                          onClick={() => onUpdateShares(person.id, -1)}
                          disabled={person.shares <= 1}
                          aria-label={`Remover 1 cota de ${person.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#0d2419] disabled:opacity-35"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="font-mono tabular-nums min-w-[2rem] text-center text-base font-bold">
                          {person.shares}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateShares(person.id, 1)}
                          aria-label={`Adicionar 1 cota para ${person.name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#0d2419]"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleStatus(person.id)}
                        aria-pressed={isPaid}
                        className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border-2 px-4 py-2 text-sm font-bold tracking-wide transition-colors ${
                          isPaid
                            ? 'border-[#047857] bg-[#047857] text-white'
                            : 'border-[#d97706] bg-[#fffbeb] text-[#92400e]'
                        }`}
                      >
                        {isPaid ? (
                          <>
                            <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                            PAGO
                          </>
                        ) : (
                          <>
                            <Clock className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                            PENDENTE
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
