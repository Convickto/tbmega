import { useEffect, useRef, useState } from 'react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { Loader2, LogOut, ShieldCheck, X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

interface AdminAuthModalProps {
  open: boolean;
  user: User | null;
  isAdmin: boolean;
  onClose: () => void;
  onAuthSuccess: () => void;
}

export function AdminAuthModal({
  open,
  user,
  isAdmin,
  onClose,
  onAuthSuccess,
}: AdminAuthModalProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      setError('');
      setSubmitting(false);
      return;
    }
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onAuthSuccess();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          'Este endereço ainda não está liberado para login. Adicione este domínio em Firebase Console → Authentication → Settings → Authorized domains.'
        );
      } else if (code === 'auth/popup-blocked') {
        setError('O navegador bloqueou a janela de login. Libere pop-ups para este site e tente novamente.');
      } else {
        setError('Não foi possível entrar agora. Tente novamente em instantes.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    setError('');
    try {
      await signOut(auth);
      onClose();
    } catch {
      setError('Não foi possível sair da conta.');
    } finally {
      setSubmitting(false);
    }
  };

  const signedInNotAdmin = Boolean(user) && !isAdmin;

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
        aria-labelledby="admin-auth-title"
        className="w-full max-w-md rounded-2xl border border-[#cfd9d2] bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ecfdf5] text-[#065f46]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="admin-auth-title"
                className="font-display text-xl font-bold text-[#0d2419]"
              >
                Área do Administrador
              </h2>
              <p className="text-sm text-[#496356]">
                Somente o responsável pode editar o bolão
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de administrador"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#496356] hover:bg-[#edf2ef]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {isAdmin && user ? (
            <>
              <div className="rounded-xl border border-[#b7dccb] bg-[#ecfdf5] p-4 text-sm text-[#064e3b]">
                <p className="font-bold">Você está conectado como administrador.</p>
                <p className="mt-1 break-all text-[#0b5840]">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={submitting}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[#c6d3cb] bg-white px-4 py-2.5 text-base font-bold text-[#1d3b2e] transition-colors hover:bg-[#f2f6f3] disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sair do modo admin
              </button>
            </>
          ) : signedInNotAdmin ? (
            <>
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
              >
                <p className="font-bold">Esta conta não tem permissão de edição.</p>
                <p className="mt-1 break-all">
                  Você entrou como <strong>{user?.email}</strong>. Apenas o administrador do bolão pode adicionar, remover ou alterar pagamentos.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={submitting}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#065f46] px-4 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Trocar conta Google
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={submitting}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#c6d3cb] bg-white px-4 py-2 text-sm font-semibold text-[#1d3b2e] hover:bg-[#f2f6f3]"
                >
                  Continuar apenas visualizando
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-[#3e594c]">
                Visitantes podem consultar a lista atualizada em tempo real e baixar o PDF. Para editar nomes, cotas ou marcar pagamentos, entre com a conta Google do administrador.
              </p>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={submitting}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#065f46] px-4 py-2.5 text-base font-bold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                )}
                Entrar com Google (Admin)
              </button>
            </>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
