import { FormEvent, useState, type ReactNode } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound } from 'lucide-react';
import { guardarChave, limparChave, waha } from '../api';
import { FluidType } from '../components/ui/fluid-type';

const markCorners =
  'M-1.3 -45.5H9.4V-17.2A8.5 8.5 0 0 0 17.9 -8.7H46V2H11.7A13 13 0 0 1 -1.3 -11ZM1.3 45.5H-9.4V17.2A8.5 8.5 0 0 0 -17.9 8.7H-46V-2H-11.7A13 13 0 0 1 1.3 11Z';

const markDiagonal = 'M-34.96 -42.04L42.04 34.96L34.96 42.04L-42.04 -34.96Z';

function Rise({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{ animation: `rh-rise 0.9s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s both` }}
    >
      <style>{`@keyframes rh-rise { from { opacity: 0; transform: translateY(20px); } } @media (prefers-reduced-motion: reduce) { @keyframes rh-rise { from { opacity: 0; } } }`}</style>
      {children}
    </div>
  );
}

export function Login({ aoConectar }: { aoConectar: () => void }) {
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
    <main className="relative flex min-h-svh w-full flex-col justify-end overflow-hidden bg-[#030508] text-white">
      {/* Iluminação atmosférica sutil atrás da tipografia */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_78%_48%_at_50%_26%,rgba(34,211,238,0.11),rgba(10,69,255,0.06)_44%,transparent_76%)]"
      />

      {/* Canvas WebGL em tela cheia com CONNECTAPI no terço superior */}
      <div
        className="absolute inset-0"
        style={{ fontFamily: "'Host Grotesk', 'Manrope', sans-serif" }}
      >
        <FluidType
          lines={['CONNECTAPI']}
          mark={{ paths: [markDiagonal], cut: markCorners }}
          colors={['#0a45ff', '#22d3ee', '#e8321f', '#ff8a1f']}
          aberration={54}
          spill={0.22}
          linger={1.2}
          swirl={1.15}
          outline="rgba(255,255,255,0.34)"
          verticalCenter={0.27}
          ambient={true}
          className="font-bold tracking-[-0.04em]"
        />
      </div>

      {/* Caixa de login ancorada abaixo, mantendo CONNECTAPI totalmente livre no topo */}
      <section className="pointer-events-none relative z-10 w-full px-4 pb-8 pt-[38svh] sm:pb-12">
        <Rise delay={0.12}>
          <form
            onSubmit={enviar}
            className="pointer-events-auto mx-auto w-full max-w-[404px] rounded-[20px] border border-white/[0.11] bg-[#080b10]/78 p-7 shadow-[0_32px_90px_rgba(0,0,0,0.82)] ring-1 ring-inset ring-white/[0.05] backdrop-blur-2xl"
          >
            <header className="mb-6">
              <h1 className="text-2xl font-semibold tracking-[-0.02em] text-white">
                Entrar no console
              </h1>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-zinc-400">
                Gerencie sessões WhatsApp, QR Codes e disparos em um só gateway.
              </p>
            </header>

            {erro && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-[13.5px] text-red-300"
              >
                {erro}
              </div>
            )}

            <div>
              <label
                htmlFor="login-apikey"
                className="mb-1.5 block text-[13.5px] font-medium text-zinc-300"
              >
                Chave de API
              </label>
              <div className="relative">
                <KeyRound
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
                />
                <input
                  id="login-apikey"
                  type={mostrar ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={chave}
                  onChange={(e) => setChave(e.target.value)}
                  placeholder="Informe sua chave de acesso"
                  required
                  className="h-11 w-full rounded-xl border border-white/15 bg-[#0c1118]/90 pl-10 pr-11 text-[14.5px] text-white placeholder:text-zinc-500 outline-none transition-[border-color,box-shadow,background-color] duration-200 focus:border-cyan-400/75 focus:bg-[#111824]/95 focus:ring-2 focus:ring-cyan-400/20"
                />
                <button
                  type="button"
                  onClick={() => setMostrar((v) => !v)}
                  aria-label={mostrar ? 'Ocultar chave' : 'Mostrar chave'}
                  className="absolute inset-y-0 right-1.5 flex w-9 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-[color] duration-150 hover:text-white"
                >
                  {mostrar ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={testando}
              className="mt-6 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0e7490] text-[14.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_12px_28px_rgba(8,145,178,0.28)] transition-[background-color,transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#0891b2] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>{testando ? 'Validando...' : 'Entrar'}</span>
              {!testando && <ArrowRight size={17} />}
            </button>
          </form>
        </Rise>
      </section>
    </main>
  );
}
