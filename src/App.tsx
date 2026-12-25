import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { AddParticipantBar } from './components/AddParticipantBar';
import { AdminAuthModal } from './components/AdminAuthModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ExportPreviewModal } from './components/ExportPreviewModal';
import { HeroHeader } from './components/HeroHeader';
import { ParticipantTable } from './components/ParticipantTable';
import { ShareModal } from './components/ShareModal';
import { SummaryStrip } from './components/SummaryStrip';
import { UndoToast } from './components/UndoToast';
import { UtilityBar } from './components/UtilityBar';
import { auth } from './lib/firebase';
import {
  checkIsAdminUser,
  clearAllParticipantDocs,
  createParticipantDoc,
  createParticipantsBulk,
  deleteParticipantDoc,
  resetAllParticipantStatuses,
  savePoolConfig,
  seedInitialPoolToFirestore,
  subscribeParticipants,
  subscribePoolConfig,
  updateParticipantFields,
} from './services/poolService';
import type {
  FilterMode,
  Participant,
  PaymentStatus,
  PoolConfig,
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

const DEFAULT_POOL_CONFIG: PoolConfig = {
  title: 'Bolão Mega da Virada da Empresa',
  drawYear: '2026',
  quotaValue: 20,
};

interface ToastState {
  message: string;
  canUndo: boolean;
}

export default function App() {
  const [poolConfig, setPoolConfig] = useState<PoolConfig>(DEFAULT_POOL_CONFIG);
  const [poolExists, setPoolExists] = useState(false);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [participantsLoaded, setParticipantsLoaded] = useState(false);
  const [liveStatus, setLiveStatus] = useState<'loading' | 'live' | 'error'>('loading');

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const [filter, setFilter] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('name');
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [previewModalOpen, setPreviewModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [lastPdfFile, setLastPdfFile] = useState<File | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const lastDeletedRef = useRef<Participant | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Track Firebase Authentication & Admin role
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        if (active) {
          setIsAdmin(false);
          setAuthReady(true);
        }
        return;
      }
      checkIsAdminUser(currentUser)
        .then((adminFlag) => {
          if (active) {
            setIsAdmin(adminFlag);
            setAuthReady(true);
          }
        })
        .catch(() => {
          if (active) {
            setIsAdmin(false);
            setAuthReady(true);
          }
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Subscribe in real time to public pool config & participants list
  useEffect(() => {
    if (!authReady) return;
    setLiveStatus('loading');

    const unsubConfig = subscribePoolConfig(
      (cfg, exists) => {
        setPoolExists(exists);
        if (cfg) {
          setPoolConfig(cfg);
        }
        setConfigLoaded(true);
        setLiveStatus('live');
      },
      () => {
        setConfigLoaded(true);
        setLiveStatus('error');
        showToast('Erro ao sincronizar configurações do bolão. Recarregue a página.');
      }
    );

    const unsubParticipants = subscribeParticipants(
      (items) => {
        setParticipants(items);
        setParticipantsLoaded(true);
        setLiveStatus('live');
      },
      () => {
        setParticipantsLoaded(true);
        setLiveStatus('error');
        showToast('Erro ao carregar participantes em tempo real. Recarregue a página.');
      }
    );

    return () => {
      unsubConfig();
      unsubParticipants();
    };
  }, [authReady]);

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

  const getNextSortOrder = () =>
    participants.reduce((max, p) => Math.max(max, p.sortOrder ?? 0), 0) + 1;

  const summary = useMemo(
    () => calculatePoolSummary(participants, poolConfig.quotaValue),
    [participants, poolConfig.quotaValue]
  );

  const visibleParticipants = useMemo(
    () =>
      filterAndSortParticipants(participants, filter, searchQuery, sortMode),
    [participants, filter, searchQuery, sortMode]
  );

  const exportParticipants = useMemo(
    () => filterAndSortParticipants(participants, 'all', '', 'name'),
    [participants]
  );

  const shareText = useMemo(
    () => buildWhatsAppSummary(poolConfig, exportParticipants),
    [poolConfig, exportParticipants]
  );

  const isLoading = !authReady || !configLoaded || !participantsLoaded;

  const handleAdminSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Você saiu do modo administrador.');
    } catch {
      showToast('Não foi possível sair da conta agora.');
    }
  };

  const handleUpdateTitle = async (title: string) => {
    if (!isAdmin || !user) return;
    try {
      await savePoolConfig({ ...poolConfig, title }, user.uid, poolExists);
      showToast('Nome do bolão atualizado para todos!');
    } catch {
      showToast('Não foi possível salvar o nome do bolão.');
    }
  };

  const handleUpdateQuota = async (quotaValue: number) => {
    if (!isAdmin || !user) return;
    try {
      await savePoolConfig({ ...poolConfig, quotaValue }, user.uid, poolExists);
      showToast('Valor da cota atualizado em tempo real!');
    } catch {
      showToast('Não foi possível salvar o novo valor da cota.');
    }
  };

  const handleSeedInitialList = async () => {
    if (!isAdmin || !user) return;
    setIsSeeding(true);
    try {
      await seedInitialPoolToFirestore(user.uid, poolExists);
      showToast('Lista inicial com 41 participantes pagos publicada em tempo real!');
    } catch {
      showToast('Não foi possível importar a lista inicial.');
    } finally {
      setIsSeeding(false);
    }
  };

  const handleAddParticipant = async (
    name: string,
    shares: number,
    status: PaymentStatus
  ) => {
    if (!isAdmin || !user) return;
    try {
      await createParticipantDoc(
        name,
        shares,
        status,
        getNextSortOrder(),
        user.uid
      );
      showToast(`${name} foi adicionado(a) na lista.`);
    } catch {
      showToast('Não foi possível adicionar o participante.');
    }
  };

  const handleAddBulkParticipants = async (names: string[]) => {
    if (!isAdmin || !user) return;
    try {
      await createParticipantsBulk(names, getNextSortOrder(), user.uid);
      showToast(
        `${names.length} ${names.length === 1 ? 'participante adicionado' : 'participantes adicionados'} como pendente.`
      );
    } catch {
      showToast('Não foi possível adicionar os nomes colados.');
    }
  };

  const handleToggleStatus = async (id: string) => {
    if (!isAdmin || !user) return;
    const target = participants.find((p) => p.id === id);
    if (!target) return;
    const nextStatus: PaymentStatus = target.status === 'paid' ? 'pending' : 'paid';
    try {
      await updateParticipantFields(id, { status: nextStatus }, user.uid);
    } catch {
      showToast('Não foi possível atualizar o status de pagamento.');
    }
  };

  const handleUpdateShares = async (id: string, delta: number) => {
    if (!isAdmin || !user) return;
    const target = participants.find((p) => p.id === id);
    if (!target) return;
    const nextShares = Math.min(99, Math.max(1, target.shares + delta));
    if (nextShares === target.shares) return;
    try {
      await updateParticipantFields(id, { shares: nextShares }, user.uid);
    } catch {
      showToast('Não foi possível atualizar a quantidade de cotas.');
    }
  };

  const handleRename = async (id: string, newName: string) => {
    if (!isAdmin || !user) return;
    try {
      await updateParticipantFields(id, { name: newName }, user.uid);
    } catch {
      showToast('Não foi possível editar o nome.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!isAdmin || !user) return;
    const target = participants.find((p) => p.id === id);
    if (!target) return;
    lastDeletedRef.current = target;
    try {
      await deleteParticipantDoc(id);
      showToast(`“${target.name}” foi removido(a).`, true, 8000);
    } catch {
      lastDeletedRef.current = null;
      showToast('Não foi possível excluir este participante.');
    }
  };

  const handleUndoDelete = async () => {
    const snapshot = lastDeletedRef.current;
    if (!snapshot || !isAdmin || !user) return;
    lastDeletedRef.current = null;

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);

    try {
      await createParticipantDoc(
        snapshot.name,
        snapshot.shares,
        snapshot.status,
        snapshot.sortOrder ?? getNextSortOrder(),
        user.uid,
        snapshot.id
      );
      showToast(`“${snapshot.name}” foi restaurado(a)!`);
    } catch {
      showToast('Não foi possível desfazer a exclusão.');
    }
  };

  const handleResetStatuses = async () => {
    if (!isAdmin || !user) return;
    try {
      await resetAllParticipantStatuses(participants, user.uid);
      showToast('Todos os participantes voltaram para pendente.');
    } catch {
      showToast('Não foi possível resetar os pagamentos.');
    }
  };

  const handleClearAll = async () => {
    if (!isAdmin || !user) return;
    try {
      await clearAllParticipantDocs(participants);
      setFilter('all');
      setSearchQuery('');
      lastDeletedRef.current = null;
      showToast('Lista limpa! Pronto para começar um novo bolão.');
    } catch {
      showToast('Não foi possível limpar a lista.');
    }
  };

  const handleCopyWhatsApp = async () => {
    let ok = false;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(shareText);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      const helper = document.createElement('textarea');
      helper.value = shareText;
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
      const file = await downloadReportPdf(poolConfig, exportParticipants);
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
      const result = await shareReportPdf(poolConfig, exportParticipants, shareText);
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
    const csv = buildCsvContent(poolConfig, exportParticipants);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = buildReportFilename(poolConfig.title, 'csv');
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
          config={poolConfig}
          isAdmin={isAdmin}
          authReady={authReady}
          hasSignedInUser={Boolean(user)}
          adminEmail={user?.email ?? null}
          liveStatus={liveStatus}
          onUpdateTitle={handleUpdateTitle}
          onUpdateQuota={handleUpdateQuota}
          onOpenAdminModal={() => setAdminModalOpen(true)}
          onSignOut={handleAdminSignOut}
        />

        <SummaryStrip summary={summary} />

        {isAdmin && (
          <AddParticipantBar
            participants={participants}
            quotaValue={poolConfig.quotaValue}
            onAddParticipant={handleAddParticipant}
            onAddBulkParticipants={handleAddBulkParticipants}
          />
        )}

        <ParticipantTable
          participants={participants}
          visibleParticipants={visibleParticipants}
          quotaValue={poolConfig.quotaValue}
          filter={filter}
          searchQuery={searchQuery}
          sortMode={sortMode}
          paidCount={summary.paidCount}
          pendingCount={summary.pendingCount}
          isAdmin={isAdmin}
          isLoading={isLoading}
          isSeeding={isSeeding}
          onFilterChange={setFilter}
          onSearchChange={setSearchQuery}
          onSortChange={setSortMode}
          onToggleStatus={handleToggleStatus}
          onUpdateShares={handleUpdateShares}
          onRename={handleRename}
          onDelete={handleDelete}
          onSeedInitialList={handleSeedInitialList}
        />

        <UtilityBar
          participantCount={participants.length}
          copied={copied}
          isExporting={isExporting}
          isAdmin={isAdmin}
          onDownloadPdf={handleDownloadPdf}
          onSharePdf={handleSharePdf}
          onOpenPreview={() => setPreviewModalOpen(true)}
          onCopyWhatsApp={handleCopyWhatsApp}
          onPrint={handlePrint}
          onExportCsv={handleExportCsv}
          onOpenResetModal={() => setResetModalOpen(true)}
        />
      </main>

      <AdminAuthModal
        open={adminModalOpen}
        user={user}
        isAdmin={isAdmin}
        onClose={() => setAdminModalOpen(false)}
        onAuthSuccess={() => {
          setAdminModalOpen(false);
        }}
      />

      <ExportPreviewModal
        open={previewModalOpen}
        config={poolConfig}
        participants={exportParticipants}
        isExporting={isExporting}
        onClose={() => setPreviewModalOpen(false)}
        onDownloadPdf={handleDownloadPdf}
        onSharePdf={handleSharePdf}
      />

      {isAdmin && (
        <ConfirmModal
          open={resetModalOpen}
          participantCount={participants.length}
          onClose={() => setResetModalOpen(false)}
          onResetStatuses={handleResetStatuses}
          onClearAll={handleClearAll}
        />
      )}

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
