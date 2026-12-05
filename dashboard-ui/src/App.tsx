import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  KeyRound,
  LogOut,
  Menu,
  MessageSquare,
  MessagesSquare,
  Moon,
  Palette,
  Smartphone,
  Sun,
  Webhook,
  X,
} from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { limparChave, obterChave, type SessionInfo, type VersionInfo, waha } from './api';
import { Login } from './paginas/Login';
import { Conversas } from './paginas/Conversas';
import { Integracao } from './paginas/Integracao';
import { Playground } from './paginas/Playground';
import { Sessoes } from './paginas/Sessoes';
import { WebhooksChaves } from './paginas/WebhooksChaves';
import { ACCENTS, aplicarAccent, obterAccentAtual, type PresetAccent } from './theme';

type ModuloId = 'sessoes' | 'conversas' | 'playground' | 'webhooks' | 'integracao';

const MENU = [
  {
    grupo: 'Operação',
    itens: [
      { id: 'sessoes' as ModuloId, rotulo: 'Sessões WhatsApp', icone: Smartphone },
      { id: 'conversas' as ModuloId, rotulo: 'Conversas', icone: MessagesSquare },
      { id: 'playground' as ModuloId, rotulo: 'Envio Rápido', icone: MessageSquare },
    ],
  },
  {
    grupo: 'Configuração',
    itens: [
      { id: 'webhooks' as ModuloId, rotulo: 'Webhooks & Chaves', icone: Webhook },
      { id: 'integracao' as ModuloId, rotulo: 'API & Documentação', icone: BookOpen },
    ],
  },
];

export default function App() {
  const [autenticado, setAutenticado] = useState<boolean>(() => Boolean(obterChave()));
  const [ativo, setAtivo] = useState<ModuloId>('sessoes');
  const [sessaoPlayground, setSessaoPlayground] = useState<string | undefined>(undefined);
  const [sessaoConversas, setSessaoConversas] = useState<string | undefined>(undefined);
  const [recolhido, setRecolhido] = useState(false);
  const [drawerAberto, setDrawerAberto] = useState(false);

  const [sessoes, setSessoes] = useState<SessionInfo[]>([]);
  const [versao, setVersao] = useState<VersionInfo | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [copiadoEndpoint, setCopiadoEndpoint] = useState(false);

  const [accentId, setAccentId] = useState<PresetAccent>(() => obterAccentAtual());
  const [tema, setTema] = useState<'light' | 'dark'>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );

  function alternarTema() {
    const proximo = tema === 'dark' ? 'light' : 'dark';
    setTema(proximo);
    document.documentElement.classList.toggle('dark', proximo === 'dark');
    try {
      localStorage.setItem('connectapi.tema', proximo);
    } catch {
      // ignora
    }
  }

  function ciclarAccent() {
    const ids = Object.keys(ACCENTS) as PresetAccent[];
    const next = ids[(ids.indexOf(accentId) + 1) % ids.length];
    setAccentId(next);
    aplicarAccent(next);
  }

  const atualizarDados = useCallback(async () => {
    if (!obterChave()) return;
    setCarregando(true);
    try {
      const [lista, ver] = await Promise.all([
        waha.listSessions(true),
        waha.version().catch(() => null),
      ]);
      setSessoes(lista);
      if (ver) setVersao(ver);
    } catch (err) {
      if ((err as Error).message.startsWith('401:')) {
        limparChave();
        setAutenticado(false);
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (!autenticado) return;
    atualizarDados();
    const timer = setInterval(atualizarDados, 5000);
    return () => clearInterval(timer);
  }, [autenticado, atualizarDados]);

  if (!autenticado) {
    return (
      <MotionConfig reducedMotion="user">
        <Login aoConectar={() => setAutenticado(true)} />
      </MotionConfig>
    );
  }

  const endpointBase = window.location.origin;
  const itemAtual = MENU.flatMap((g) => g.itens).find((i) => i.id === ativo);
  const conectadasCount = sessoes.filter((s) => s.status === 'WORKING').length;

  function selecionar(id: ModuloId) {
    setAtivo(id);
    setDrawerAberto(false);
  }

  const SidebarConteudo = (
    <div className="flex h-full flex-col border-r border-white/5 bg-[#111516] text-zinc-300">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ background: 'color-mix(in srgb, var(--hd-a400) 22%, transparent)', color: 'var(--hd-a400)' }}
          >
            <svg viewBox="-52 -52 104 104" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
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
          {!recolhido && (
            <div className="truncate">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-extrabold tracking-[-0.02em] text-white">CONNECT API</span>
              </div>
              <div className="text-[12px] font-medium text-zinc-400">Gateway WhatsApp</div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setRecolhido(!recolhido)}
          className="hidden cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-white/10 hover:text-white lg:inline-flex"
          title={recolhido ? 'Expandir menu' : 'Recolher menu'}
        >
          {recolhido ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
        <button
          type="button"
          onClick={() => setDrawerAberto(false)}
          className="cursor-pointer rounded-md p-1 text-zinc-400 hover:bg-white/10 lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
        {MENU.map((sec) => (
          <div key={sec.grupo}>
            {!recolhido && (
              <div className="px-3 pb-1.5 text-[12px] font-semibold tracking-wide text-zinc-500">
                {sec.grupo}
              </div>
            )}
            <div className="space-y-1">
              {sec.itens.map((item) => {
                const Icone = item.icone;
                const isAtivo = ativo === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selecionar(item.id)}
                    title={item.rotulo}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-[14px] transition-[background-color,color] duration-150 ${
                      isAtivo ? 'bg-white/10 font-semibold text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icone
                        size={17}
                        style={{ color: isAtivo ? 'var(--hd-a400)' : undefined }}
                        className="shrink-0"
                      />
                      {!recolhido && <span className="truncate">{item.rotulo}</span>}
                    </span>
                    {item.id === 'sessoes' && !recolhido && sessoes.length > 0 && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[12px] font-bold"
                        style={{
                          background: 'color-mix(in srgb, var(--hd-a400) 20%, transparent)',
                          color: 'var(--hd-a400)',
                        }}
                      >
                        {conectadasCount}/{sessoes.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div className="border-t border-white/10 pt-3">
          <a
            href="/swagger"
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14px] text-zinc-400 transition-[background-color,color] duration-150 hover:bg-white/5 hover:text-zinc-200"
          >
            <ExternalLink size={16} className="shrink-0" />
            {!recolhido && <span>Swagger OpenAPI</span>}
          </a>
        </div>
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => {
            limparChave();
            setAutenticado(false);
          }}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium text-zinc-400 transition-[background-color,color] duration-150 hover:bg-white/5 hover:text-white"
        >
          <LogOut size={16} className="shrink-0" />
          {!recolhido && <span>Trocar Chave API</span>}
        </button>
      </div>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <aside className={`hidden shrink-0 transition-[width] duration-200 lg:block ${recolhido ? 'w-[72px]' : 'w-[250px]'}`}>
          <div className="fixed inset-y-0 left-0 z-30" style={{ width: recolhido ? 72 : 250 }}>
            {SidebarConteudo}
          </div>
        </aside>

        {drawerAberto && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="w-[260px] shrink-0">{SidebarConteudo}</div>
            <div className="flex-1 bg-black/50 backdrop-blur-xs" onClick={() => setDrawerAberto(false)} />
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border)] px-4 backdrop-blur-md lg:px-7"
            style={{ backgroundColor: 'var(--hd-bar)' }}
          >
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerAberto(true)}
                className="cursor-pointer rounded-lg p-2 text-[var(--muted-foreground)] hover:bg-[var(--muted)] lg:hidden"
              >
                <Menu size={20} />
              </button>
              <div className="flex items-center gap-2 text-[14.5px]">
                <span className="hidden font-medium text-[var(--hd-faint)] sm:inline">CONNECT API</span>
                <span className="hidden text-[var(--hd-faint)] sm:inline">/</span>
                <span className="font-bold text-[var(--foreground)]">{itemAtual?.rotulo}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[13px] md:flex">
                <span className="font-mono text-[var(--muted-foreground)]">{endpointBase}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(endpointBase);
                    setCopiadoEndpoint(true);
                    setTimeout(() => setCopiadoEndpoint(false), 1800);
                  }}
                  className="cursor-pointer rounded-md p-1 text-[var(--hd-ink-accent)] hover:bg-[var(--hd-soft)]"
                  title="Copiar URL base"
                >
                  {copiadoEndpoint ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>

              <button
                type="button"
                onClick={ciclarAccent}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 text-[13px] font-semibold text-[var(--foreground)] hover:bg-[var(--muted)]"
                title={`Paleta atual: ${ACCENTS[accentId].label}`}
              >
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: ACCENTS[accentId].swatch }}
                />
                <Palette size={14} className="hidden text-[var(--muted-foreground)] sm:inline" />
              </button>

              <button
                type="button"
                onClick={alternarTema}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]"
                title={tema === 'dark' ? 'Modo claro' : 'Modo escuro'}
              >
                {tema === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <button
                type="button"
                onClick={() => {
                  limparChave();
                  setAutenticado(false);
                }}
                className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] px-3 text-[13px] font-semibold text-[var(--foreground)] hover:bg-[var(--muted)] sm:inline-flex"
                title="Alterar chave X-Api-Key"
              >
                <KeyRound size={14} style={{ color: 'var(--hd-ink-accent)' }} />
                <span>Chave</span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
            {ativo === 'sessoes' && (
              <Sessoes
                sessoes={sessoes}
                versao={versao}
                carregando={carregando}
                aoAtualizar={atualizarDados}
                aoAbrirPlayground={(nome) => {
                  setSessaoPlayground(nome);
                  setAtivo('playground');
                }}
                aoAbrirConversas={(nome) => {
                  setSessaoConversas(nome);
                  setAtivo('conversas');
                }}
              />
            )}
            {ativo === 'conversas' && (
              <Conversas sessoes={sessoes} sessaoInicial={sessaoConversas} />
            )}
            {ativo === 'playground' && (
              <Playground sessoes={sessoes} sessaoInicial={sessaoPlayground} />
            )}
            {ativo === 'webhooks' && (
              <WebhooksChaves sessoes={sessoes} aoAtualizar={atualizarDados} />
            )}
            {ativo === 'integracao' && (
              <Integracao sessoes={sessoes} versao={versao} />
            )}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
