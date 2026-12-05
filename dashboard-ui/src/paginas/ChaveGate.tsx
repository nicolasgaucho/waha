import { FormEvent, useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react';
import { motion } from 'motion/react';
import { guardarChave, limparChave, waha } from '../api';

export function ChaveGate({ aoConectar }: { aoConectar: () => void }) {
  const [chave, setChave] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState('');
  const [testando, setTestando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const limpa = chave.trim();
    if (!limpa) return;
    setErro('');
    setTestando(true);
    try {
      guardarChave(limpa);
      await waha.listSessions(true);
      aoConectar();
    } catch (err) {
      limparChave();
      setErro((err as Error).message || 'Chave de API inválida.');
    } finally {
      setTestando(false);
    }
  }

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-[var(--background)] p-4">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="hd-card w-full max-w-[430px] p-7 sm:p-8"
      >
        <div className="mb-6 flex items-center gap-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{ background: 'color-mix(in srgb, var(--hd-a400) 18%, transparent)', color: 'var(--hd-ink-accent)' }}
          >
            <svg viewBox="-52 -52 104 104" className="h-5 w-5" fill="none" aria-hidden="true">
              <path
                d="M-34.96 -42.04L42.04 34.96L34.96 42.04L-42.04 -34.96Z"
                fill="currentColor"
                opacity="0.72"
              />
              <path
                d="M-1.3 -45.5H9.4V-17.2A8.5 8.5 0 0 0 17.9 -8.7H46V2H11.7A13 13 0 0 1 -1.3 -11ZM1.3 45.5H-9.4V17.2A8.5 8.5 0 0 0 -17.9 8.7H-46V-2H-11.7A13 13 0 0 1 1.3 11Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-[-0.02em] text-[var(--foreground)]">CONNECT API</h1>
            <p className="text-[13.5px] text-[var(--muted-foreground)]">Gateway HTTP para sessões do WhatsApp</p>
          </div>
        </div>

        <p className="mb-5 text-[14px] leading-relaxed text-[var(--muted-foreground)]">
          Informe sua chave de API para gerenciar conexões, ler QR Codes e disparar mensagens.
        </p>

        {erro && (
          <div
            role="alert"
            className="mb-4 rounded-xl border px-3.5 py-2.5 text-[13.5px]"
            style={{
              backgroundColor: 'var(--hd-rose-bg)',
              color: 'var(--hd-rose)',
              borderColor: 'color-mix(in srgb, var(--hd-rose) 30%, transparent)',
            }}
          >
            {erro}
          </div>
        )}

        <form onSubmit={enviar} className="space-y-4">
          <div>
            <label htmlFor="api-key-input" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
              Chave de API (X-Api-Key)
            </label>
            <div className="relative">
              <KeyRound
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--hd-faint)]"
              />
              <input
                id="api-key-input"
                type={mostrar ? 'text' : 'password'}
                value={chave}
                onChange={(e) => setChave(e.target.value)}
                placeholder="Cole sua WAHA_API_KEY"
                required
                className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] pl-10 pr-11 text-[14px] text-[var(--foreground)] placeholder:text-[var(--hd-faint)] outline-none transition-[border-color,box-shadow] duration-200 focus:border-[var(--hd-ink-accent)]"
              />
              <button
                type="button"
                onClick={() => setMostrar((v) => !v)}
                aria-label={mostrar ? 'Ocultar chave' : 'Mostrar chave'}
                className="absolute inset-y-0 right-1.5 flex w-9 cursor-pointer items-center justify-center rounded-lg text-[var(--hd-faint)] transition-[color] duration-150 hover:text-[var(--foreground)]"
              >
                {mostrar ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={testando}
            className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-[14px] font-semibold transition-[opacity,transform] duration-200 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
          >
            <span>{testando ? 'Validando chave...' : 'Conectar ao Painel'}</span>
            {!testando && <ArrowRight size={16} />}
          </button>
        </form>
      </motion.div>
    </main>
  );
}
