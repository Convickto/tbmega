import { useEffect, useMemo, useRef, useState } from 'react';
import { AddParticipantBar } from './components/AddParticipantBar';
import { ConfirmModal } from './components/ConfirmModal';
import { ExportPreviewModal } from './components/ExportPreviewModal';
import { HeroHeader } from './components/HeroHeader';
import { ParticipantTable } from './components/ParticipantTable';
import { ShareModal } from './components/ShareModal';
import { SummaryStrip } from './components/SummaryStrip';
import { UndoToast } from './components/UndoToast';
import { UtilityBar } from './components/UtilityBar';
import type {
  FilterMode,
  Participant,
  PaymentStatus,
  PoolState,
  SortMode,
} from './types/pool';
import { downloadReportPdf, shareReportPdf } from './utils/exportReport';
import {
  buildCsvContent,
  buildWhatsAppSummary,
  calculatePoolSummary,
  filterAndSortParticipants,
} from './utils/poolMath';
import { buildReportFilename } from './utils/reportLayout';
import { createId, loadPoolState, savePoolState } from './utils/storage';

interface DeletedSnapshot {
  participant: Participant;
  index: number;
}

interface ToastState {
  message: string;
  canUndo: boolean;
}

export default function App() {
  const [poolState, setPoolState] = useState<PoolState>(() => loadPoolState());
  const [filter, setFilter] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('order');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [lastPdfFile, setLastPdfFile] = useState<File | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const lastDeletedRef = useRef<DeletedSnapshot | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    savePoolState(poolState);
  }, [poolState]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (message: string, canUndo = false, durationMs = 6000) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, canUndo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      if (canUndo) {
        lastDeletedRef.current = null;
      }
    }, durationMs);
  };

  const summary = useMemo(
    () => calculatePoolSummary(poolState.participants, poolState.config.quotaValue),
    [poolState.participants, poolState.config.quotaValue]
  );

  const visibleParticipants = useMemo(
    () =>
      filterAndSortParticipants(
        poolState.participants,
        filter,
        searchQuery,
        sortMode
      ),
    [poolState.participants, filter, searchQuery, sortMode]
  );

  const shareText = useMemo(
    () => buildWhatsAppSummary(poolState.config, poolState.participants),
    [poolState.config, poolState.participants]
  );

  const handleUpdateTitle = (title: string) => {
    setPoolState((prev) => ({
      ...prev,
      config: { ...prev.config, title },
    }));
  };

  const handleUpdateQuota = (quotaValue: number) => {
    setPoolState((prev) => ({
      ...prev,
      config: { ...prev.config, quotaValue },
    }));
  };

  const handleAddParticipant = (
    name: string,
    shares: number,
    status: PaymentStatus
  ) => {
    const newPerson: Participant = {
      id: createId(),
      name,
      shares: Math.max(1, Math.floor(shares)),
      status,
      createdAt: Date.now(),
    };
    setPoolState((prev) => ({
      ...prev,
      participants: [...prev.participants, newPerson],
    }));
    showToast(`${name} foi adicionado(a) na lista.`);
  };

  const handleAddBulkParticipants = (names: string[]) => {
    const now = Date.now();
    const added: Participant[] = names.map((name, idx) => ({
      id: createId(),
      name,
      shares: 1,
      status: 'pending',
      createdAt: now + idx,
    }));
    setPoolState((prev) => ({
      ...prev,
      participants: [...prev.participants, ...added],
    }));
    showToast(
      `${added.length} ${added.length === 1 ? 'participante adicionado' : 'participantes adicionados'} como pendente.`
    );
  };

  const handleToggleStatus = (id: string) => {
    setPoolState((prev) => ({
      ...prev,
      participants: prev.participants.map((person) =>
        person.id === id
          ? {
              ...person,
              status: person.status === 'paid' ? 'pending' : 'paid',
            }
          : person
      ),
    }));
  };

  const handleUpdateShares = (id: string, delta: number) => {
    setPoolState((prev) => ({
      ...prev,
      participants: prev.participants.map((person) =>
        person.id === id
          ? { ...person, shares: Math.min(99, Math.max(1, person.shares + delta)) }
          : person
      ),
    }));
  };

  const handleRename = (id: string, newName: string) => {
    setPoolState((prev) => ({
      ...prev,
      participants: prev.participants.map((person) =>
        person.id === id ? { ...person, name: newName } : person
      ),
    }));
  };

  const handleDelete = (id: string) => {
    const idx = poolState.participants.findIndex((p) => p.id === id);
    if (idx === -1) return;
    const removed = poolState.participants[idx];
    lastDeletedRef.current = { participant: removed, index: idx };

    setPoolState((prev) => ({
      ...prev,
      participants: prev.participants.filter((person) => person.id !== id),
    }));
    showToast(`“${removed.name}” foi removido(a).`, true, 8000);
  };

  const handleUndoDelete = () => {
    const snapshot = lastDeletedRef.current;
    if (!snapshot) return;
    lastDeletedRef.current = null;

    setPoolState((prev) => {
      const next = [...prev.participants];
      const safeIndex = Math.min(snapshot.index, next.length);
      next.splice(safeIndex, 0, snapshot.participant);
      return { ...prev, participants: next };
    });

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  };

  const handleResetStatuses = () => {
    setPoolState((prev) => ({
      ...prev,
      participants: prev.participants.map((person) => ({
        ...person,
        status: 'pending',
      })),
    }));
    showToast('Todos os participantes voltaram para pendente.');
  };

  const handleClearAll = () => {
    setPoolState((prev) => ({ ...prev, participants: [] }));
    setFilter('all');
    setSearchQuery('');
    lastDeletedRef.current = null;
    showToast('Lista limpa! Pronto para começar um novo bolão.');
  };

  const handleCopyWhatsApp = async () => {
    const text = shareText;
    let ok = false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', 'true');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      document.body.removeChild(helper);
    }

    if (ok) {
      setCopied(true);
      showToast('Resumo copiado! Agora é só colar no grupo do WhatsApp.');
      window.setTimeout(() => setCopied(false), 3000);
    } else {
      showToast('Não foi possível copiar automaticamente. Tente baixar a planilha CSV.');
    }
  };

  const handleDownloadPdf = async () => {
    setIsExporting(true);
    try {
      const file = await downloadReportPdf(poolState.config, poolState.participants);
      setLastPdfFile(file);
      showToast('PDF para celular salvo com sucesso!');
    } catch {
      showToast('Não foi possível gerar o PDF. Tente novamente.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSharePdf = async () => {
    setIsExporting(true);
    try {
      const result = await shareReportPdf(
        poolState.config,
        poolState.participants,
        shareText
      );
      setLastPdfFile(result.file);
      if (result.status === 'shared') {
        showToast('PDF compartilhado!');
      } else if (result.status === 'fallback') {
        setPreviewModalOpen(false);
        setShareModalOpen(true);
        showToast('PDF baixado! Escolha abaixo onde deseja enviar.');
      }
    } catch {
      showToast('Não foi possível compartilhar o PDF. Tente novamente.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildCsvContent(poolState.config, poolState.participants);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildReportFilename(poolState.config.title, 'csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Planilha CSV baixada com sucesso.');
  };

  const handlePrint = () => {
    showToast('Abrindo impressão. Se não abrir aqui, clique em “Exportar PDF (Celular)”.');
    window.setTimeout(() => {
      try {
        window.print();
      } catch {
        showToast('Impressão bloqueada nesta janela. Use “Exportar PDF (Celular)”.');
      }
    }, 150);
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] px-4 py-6 sm:px-6 sm:py-8">
      <main className="mx-auto max-w-[1180px] space-y-6">
        <HeroHeader
          config={poolState.config}
          onUpdateTitle={handleUpdateTitle}
          onUpdateQuota={handleUpdateQuota}
        />

        <SummaryStrip summary={summary} />

        <AddParticipantBar
          participants={poolState.participants}
          quotaValue={poolState.config.quotaValue}
          onAddParticipant={handleAddParticipant}
          onAddBulkParticipants={handleAddBulkParticipants}
        />

        <ParticipantTable
          participants={poolState.participants}
          visibleParticipants={visibleParticipants}
          quotaValue={poolState.config.quotaValue}
          filter={filter}
          searchQuery={searchQuery}
          sortMode={sortMode}
          paidCount={summary.paidCount}
          pendingCount={summary.pendingCount}
          onFilterChange={setFilter}
          onSearchChange={setSearchQuery}
          onSortChange={setSortMode}
          onToggleStatus={handleToggleStatus}
          onUpdateShares={handleUpdateShares}
          onRename={handleRename}
          onDelete={handleDelete}
        />

        <UtilityBar
          participantCount={poolState.participants.length}
          copied={copied}
          isExporting={isExporting}
          onDownloadPdf={handleDownloadPdf}
          onSharePdf={handleSharePdf}
          onOpenPreview={() => setPreviewModalOpen(true)}
          onCopyWhatsApp={handleCopyWhatsApp}
          onPrint={handlePrint}
          onExportCsv={handleExportCsv}
          onOpenResetModal={() => setResetModalOpen(true)}
        />
      </main>

      <ExportPreviewModal
        open={previewModalOpen}
        config={poolState.config}
        participants={poolState.participants}
        isExporting={isExporting}
        onClose={() => setPreviewModalOpen(false)}
        onDownloadPdf={handleDownloadPdf}
        onSharePdf={handleSharePdf}
      />

      <ShareModal
        open={shareModalOpen}
        title={poolState.config.title}
        shareText={shareText}
        pdfFile={lastPdfFile}
        copied={copied}
        onCopyText={handleCopyWhatsApp}
        onClose={() => setShareModalOpen(false)}
      />

      <ConfirmModal
        open={resetModalOpen}
        participantCount={poolState.participants.length}
        onClose={() => setResetModalOpen(false)}
        onResetStatuses={handleResetStatuses}
        onClearAll={handleClearAll}
      />

      {toast && (
        <UndoToast
          message={toast.message}
          onUndo={toast.canUndo ? handleUndoDelete : undefined}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
}
