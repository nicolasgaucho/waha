import { FormEvent, useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  Hash,
  LogOut,
  MessageSquare,
  MessagesSquare,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  RotateCw,
  Smartphone,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  formatarTelefoneLimpo,
  pedirBlobUrl,
  type SessionInfo,
  type SessionStatus,
  type VersionInfo,
  waha,
} from '../api';

const STATUS_META: Record<SessionStatus, { rotulo: string; cor: string; fundo: string }> = {
  WORKING: { rotulo: 'Conectado', cor: 'var(--hd-good)', fundo: 'var(--hd-good-bg)' },
  SCAN_QR_CODE: { rotulo: 'Aguardando QR', cor: 'var(--hd-amber)', fundo: 'var(--hd-amber-bg)' },
  STARTING: { rotulo: 'Iniciando', cor: 'var(--hd-ink-accent)', fundo: 'var(--hd-soft)' },
  STOPPED: { rotulo: 'Parado', cor: 'var(--muted-foreground)', fundo: 'var(--muted)' },
  FAILED: { rotulo: 'Falha', cor: 'var(--hd-rose)', fundo: 'var(--hd-rose-bg)' },
};

const EVENTOS_PADRAO = ['message', 'message.any', 'session.status', 'message.ack'];

export function Sessoes({
  sessoes,
  versao,
  carregando,
  aoAtualizar,
  aoAbrirPlayground,
  aoAbrirConversas,
}: {
  sessoes: SessionInfo[];
  versao: VersionInfo | null;
  carregando: boolean;
  aoAtualizar: () => Promise<void>;
  aoAbrirPlayground: (sessionName: string) => void;
  aoAbrirConversas: (sessionName: string) => void;
}) {
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState<string | null>(null);

  const [modalCriar, setModalCriar] = useState(false);
  const [novoNome, setNovoNome] = useState('default');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [iniciarAoCriar, setIniciarAoCriar] = useState(true);
  const [criando, setCriando] = useState(false);

  const [sessaoQr, setSessaoQr] = useState<string | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [qrErro, setQrErro] = useState('');
  const [qrCarregando, setQrCarregando] = useState(false);
  const [modoPareamento, setModoPareamento] = useState<'qr' | 'codigo'>('qr');
  const [telefoneCodigo, setTelefoneCodigo] = useState('');
  const [codigoGerado, setCodigoGerado] = useState('');
  const [pedindoCodigo, setPedindoCodigo] = useState(false);
  const [copiadoCodigo, setCopiadoCodigo] = useState(false);

  const [sessaoPrint, setSessaoPrint] = useState<string | null>(null);
  const [printUrl, setPrintUrl] = useState<string | null>(null);
  const [printErro, setPrintErro] = useState('');
  const [printCarregando, setPrintCarregando] = useState(false);

  const conectadas = sessoes.filter((s) => s.status === 'WORKING').length;
  const aguardandoQr = sessoes.filter((s) => s.status === 'SCAN_QR_CODE' || s.status === 'STARTING').length;
  const inativas = sessoes.length - conectadas - aguardandoQr;

  async function executarAcao(nome: string, fn: () => Promise<unknown>) {
    setErro('');
    setOcupado(nome);
    try {
      await fn();
      await aoAtualizar();
    } catch (err) {
      setErro((err as Error).message || 'Falha ao executar ação.');
    } finally {
      setOcupado(null);
    }
  }

  async function carregarQr(nome: string) {
    setQrCarregando(true);
    setQrErro('');
    try {
      const nextUrl = await pedirBlobUrl(`/api/${encodeURIComponent(nome)}/auth/qr`, 'image/png');
      setQrUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } catch (err) {
      setQrErro((err as Error).message || 'QR Code ainda não disponível. Aguarde alguns segundos.');
    } finally {
      setQrCarregando(false);
    }
  }

  useEffect(() => {
    if (!sessaoQr) {
      setQrUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }
    const atual = sessoes.find((s) => s.name === sessaoQr);
    if (atual?.status === 'WORKING') {
      setSessaoQr(null);
      return;
    }
    if (modoPareamento === 'qr') {
      carregarQr(sessaoQr);
      const timer = setInterval(() => carregarQr(sessaoQr), 5000);
      return () => clearInterval(timer);
    }
  }, [sessaoQr, modoPareamento, sessoes.find((s) => s.name === sessaoQr)?.status]);

  useEffect(() => {
    return () => {
      if (qrUrl) URL.revokeObjectURL(qrUrl);
      if (printUrl) URL.revokeObjectURL(printUrl);
    };
  }, []);

  async function criarSessao(e: FormEvent) {
    e.preventDefault();
    const nomeLimpo = novoNome.trim();
    if (!nomeLimpo) return;
    setErro('');
    setCriando(true);
    try {
      const config = webhookUrl.trim()
        ? { webhooks: [{ url: webhookUrl.trim(), events: EVENTOS_PADRAO }] }
        : undefined;
      await waha.createSession({ name: nomeLimpo, start: iniciarAoCriar, config });
      setModalCriar(false);
      setNovoNome('');
      setWebhookUrl('');
      await aoAtualizar();
      if (iniciarAoCriar) {
        setModoPareamento('qr');
        setCodigoGerado('');
        setSessaoQr(nomeLimpo);
      }
    } catch (err) {
      setErro((err as Error).message || 'Não foi possível criar a sessão.');
    } finally {
      setCriando(false);
    }
  }

  async function solicitarCodigoPareamento(e: FormEvent) {
    e.preventDefault();
    if (!sessaoQr) return;
    const digits = telefoneCodigo.replace(/\D/g, '');
    if (!digits) {
      setQrErro('Informe o telefone com DDI e DDD (ex: 5511999999999).');
      return;
    }
    setQrErro('');
    setPedindoCodigo(true);
    try {
      const res = await waha.requestPairingCode(sessaoQr, digits);
      setCodigoGerado(res.code || '');
    } catch (err) {
      setQrErro((err as Error).message || 'Falha ao gerar código de pareamento.');
    } finally {
      setPedindoCodigo(false);
    }
  }

  async function abrirScreenshot(nome: string) {
    setSessaoPrint(nome);
    setPrintErro('');
    setPrintCarregando(true);
    try {
      const url = await pedirBlobUrl(`/api/screenshot?session=${encodeURIComponent(nome)}`, 'image/png');
      setPrintUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
    } catch (err) {
      setPrintErro((err as Error).message || 'Não foi possível capturar a tela desta sessão.');
    } finally {
      setPrintCarregando(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="hd-hero p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-white sm:text-[28px]">
              Conexões WhatsApp
            </h2>
            <p className="mt-1.5 max-w-[56ch] text-[14.5px] leading-relaxed text-white/75">
              Crie sessões, escaneie o QR Code em segundos e acompanhe o status das instâncias conectadas.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => aoAtualizar()}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-white/18 bg-white/8 px-4 text-[14px] font-semibold text-white transition-[background-color] duration-150 hover:bg-white/15"
            >
              <RefreshCw size={16} className={carregando ? 'animate-spin' : ''} />
              <span>Atualizar</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNovoNome(sessoes.some((s) => s.name === 'default') ? '' : 'default');
                setModalCriar(true);
              }}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-5 text-[14px] font-bold text-[#0a3338] shadow-lg transition-[transform,opacity] duration-150 hover:opacity-95 active:scale-[0.98]"
            >
              <Plus size={17} />
              <span>Nova Conexão</span>
            </button>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 border-t border-white/12 pt-5 sm:grid-cols-3">
          <div>
            <div className="text-[13.5px] text-white/65">Sessões ativas</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-white">{conectadas}</div>
          </div>
          <div>
            <div className="text-[13.5px] text-white/65">Aguardando leitura de QR</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-white">{aguardandoQr}</div>
          </div>
          <div>
            <div className="text-[13.5px] text-white/65">Motor em execução</div>
            <div className="mt-1 text-2xl font-bold tracking-tight text-white">
              {versao ? `${versao.engine} · ${versao.version}` : `${inativas} inativas`}
            </div>
          </div>
        </div>
      </section>

      {erro && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-2xl border px-4 py-3 text-[14px]"
          style={{
            backgroundColor: 'var(--hd-rose-bg)',
            color: 'var(--hd-rose)',
            borderColor: 'color-mix(in srgb, var(--hd-rose) 30%, transparent)',
          }}
        >
          <span>{erro}</span>
          <button type="button" onClick={() => setErro('')} className="cursor-pointer p-1 opacity-80 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

      {sessoes.length === 0 ? (
        <div className="hd-card flex flex-col items-center justify-center px-6 py-14 text-center">
          <div
            className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--hd-soft)', color: 'var(--hd-ink-accent)' }}
          >
            <Smartphone size={26} />
          </div>
          <h3 className="text-lg font-bold text-[var(--foreground)]">Nenhuma conexão criada ainda</h3>
          <p className="mt-1.5 max-w-md text-[14px] text-[var(--muted-foreground)]">
            Clique no botão abaixo para criar sua primeira instância WhatsApp e gerar o QR Code de pareamento.
          </p>
          <button
            type="button"
            onClick={() => {
              setNovoNome('default');
              setModalCriar(true);
            }}
            className="mt-6 inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 text-[14px] font-semibold transition-[opacity] duration-150 hover:opacity-90"
            style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
          >
            <Plus size={17} />
            <span>Criar primeira sessão</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {sessoes.map((s) => {
            const meta = STATUS_META[s.status] || STATUS_META.STOPPED;
            const emExecucao = ocupado === s.name;
            const telefone = formatarTelefoneLimpo(s.me?.id);
            const webhooksCount = s.config?.webhooks?.length || 0;

            return (
              <motion.article
                key={s.name}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="hd-card flex flex-col justify-between p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="truncate text-lg font-bold tracking-tight text-[var(--foreground)]">
                        {s.name}
                      </h3>
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold"
                        style={{ backgroundColor: meta.fundo, color: meta.cor }}
                      >
                        {meta.rotulo}
                      </span>
                    </div>

                    <div className="mt-2 space-y-1 text-[14px] text-[var(--muted-foreground)]">
                      {s.me?.pushName || telefone ? (
                        <p className="font-medium text-[var(--foreground)]">
                          {s.me?.pushName ? `${s.me.pushName} · ` : ''}
                          {telefone || 'Número vinculado'}
                        </p>
                      ) : (
                        <p>
                          {s.status === 'SCAN_QR_CODE'
                            ? 'Escaneie o QR Code para vincular o aparelho.'
                            : 'Sessão pronta para iniciar ou configurar.'}
                        </p>
                      )}
                      <p className="text-[13.5px] text-[var(--hd-faint)]">
                        Engine {s.engine?.engine || versao?.engine || 'WEBJS'} · {webhooksCount} webhook(s)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4">
                  {s.status === 'SCAN_QR_CODE' && (
                    <button
                      type="button"
                      onClick={() => {
                        setModoPareamento('qr');
                        setCodigoGerado('');
                        setSessaoQr(s.name);
                      }}
                      className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-[13.5px] font-semibold transition-[opacity] duration-150 hover:opacity-90"
                      style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
                    >
                      <QrCode size={15} />
                      <span>Escanear QR Code</span>
                    </button>
                  )}

                  {s.status === 'WORKING' && (
                    <>
                      <button
                        type="button"
                        onClick={() => aoAbrirConversas(s.name)}
                        className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-[13.5px] font-semibold transition-[opacity] duration-150 hover:opacity-90"
                        style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
                      >
                        <MessagesSquare size={15} />
                        <span>Conversas</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => aoAbrirPlayground(s.name)}
                        className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-[13.5px] font-medium text-[var(--foreground)] transition-[border-color] duration-150 hover:border-[var(--hd-hair-strong)]"
                      >
                        <MessageSquare size={15} />
                        <span>Envio Rápido</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => abrirScreenshot(s.name)}
                        className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-[13.5px] font-medium text-[var(--foreground)] transition-[border-color] duration-150 hover:border-[var(--hd-hair-strong)]"
                      >
                        <Camera size={15} />
                        <span>Tela</span>
                      </button>
                    </>
                  )}

                  {(s.status === 'STOPPED' || s.status === 'FAILED') && (
                    <button
                      type="button"
                      disabled={emExecucao}
                      onClick={() => executarAcao(s.name, () => waha.startSession(s.name))}
                      className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-[13.5px] font-semibold transition-[opacity] duration-150 hover:opacity-90 disabled:opacity-50"
                      style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
                    >
                      <Play size={15} />
                      <span>Iniciar</span>
                    </button>
                  )}

                  {s.status !== 'STOPPED' && (
                    <>
                      <button
                        type="button"
                        disabled={emExecucao}
                        onClick={() => executarAcao(s.name, () => waha.restartSession(s.name))}
                        className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-[13.5px] font-medium text-[var(--foreground)] transition-[border-color] duration-150 hover:border-[var(--hd-hair-strong)] disabled:opacity-50"
                      >
                        <RotateCw size={14} className={emExecucao ? 'animate-spin' : ''} />
                        <span>Reiniciar</span>
                      </button>
                      <button
                        type="button"
                        disabled={emExecucao}
                        onClick={() => executarAcao(s.name, () => waha.stopSession(s.name))}
                        className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-[13.5px] font-medium text-[var(--foreground)] transition-[border-color] duration-150 hover:border-[var(--hd-hair-strong)] disabled:opacity-50"
                      >
                        <Square size={14} />
                        <span>Parar</span>
                      </button>
                    </>
                  )}

                  {s.status === 'WORKING' && (
                    <button
                      type="button"
                      disabled={emExecucao}
                      onClick={() => {
                        if (confirm(`Desconectar o WhatsApp da sessão "${s.name}"?`)) {
                          executarAcao(s.name, () => waha.logoutSession(s.name));
                        }
                      }}
                      className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-[13.5px] font-medium text-[var(--muted-foreground)] transition-[color] duration-150 hover:text-[var(--hd-amber)] disabled:opacity-50"
                    >
                      <LogOut size={14} />
                      <span>Desconectar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={emExecucao}
                    onClick={() => {
                      if (confirm(`Excluir permanentemente a sessão "${s.name}"?`)) {
                        executarAcao(s.name, () => waha.deleteSession(s.name));
                      }
                    }}
                    aria-label={`Excluir sessão ${s.name}`}
                    className="ml-auto inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-[13.5px] font-medium text-[var(--hd-faint)] transition-[color,background-color] duration-150 hover:bg-[var(--hd-rose-bg)] hover:text-[var(--hd-rose)] disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                    <span>Excluir</span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {modalCriar && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="hd-card w-full max-w-md p-6"
            >
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[var(--foreground)]">Nova Conexão WhatsApp</h3>
                <button
                  type="button"
                  onClick={() => setModalCriar(false)}
                  className="cursor-pointer rounded-lg p-1.5 text-[var(--hd-faint)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={criarSessao} className="space-y-4">
                <div>
                  <label htmlFor="nova-sessao-nome" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                    Nome da sessão
                  </label>
                  <input
                    id="nova-sessao-nome"
                    type="text"
                    value={novoNome}
                    onChange={(e) => setNovoNome(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                    placeholder="ex: atendimento ou default"
                    required
                    className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--hd-faint)] outline-none focus:border-[var(--hd-ink-accent)]"
                  />
                  <p className="mt-1 text-[13px] text-[var(--hd-faint)]">
                    Use letras, números, hífen ou sublinhado.
                  </p>
                </div>

                <div>
                  <label htmlFor="nova-sessao-webhook" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                    URL de Webhook (opcional)
                  </label>
                  <input
                    id="nova-sessao-webhook"
                    type="url"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://seu-sistema.com/webhook/whatsapp"
                    className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--hd-faint)] outline-none focus:border-[var(--hd-ink-accent)]"
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 text-[14px] text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={iniciarAoCriar}
                    onChange={(e) => setIniciarAoCriar(e.target.checked)}
                    className="h-4 w-4 rounded accent-[var(--hd-a700)]"
                  />
                  <span>Iniciar imediatamente e abrir QR Code</span>
                </label>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalCriar(false)}
                    className="h-10 cursor-pointer rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 text-[14px] font-medium text-[var(--foreground)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={criando}
                    className="h-10 cursor-pointer rounded-xl px-5 text-[14px] font-semibold disabled:opacity-50"
                    style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
                  >
                    {criando ? 'Criando...' : 'Criar Conexão'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sessaoQr && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="hd-card w-full max-w-md p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-[var(--foreground)]">Conectar "{sessaoQr}"</h3>
                  <p className="text-[13.5px] text-[var(--muted-foreground)]">
                    Abra o WhatsApp no celular → Aparelhos conectados.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSessaoQr(null)}
                  className="cursor-pointer rounded-lg p-1.5 text-[var(--hd-faint)] hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="mb-5 grid grid-cols-2 rounded-xl bg-[var(--muted)] p-1">
                <button
                  type="button"
                  onClick={() => setModoPareamento('qr')}
                  className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[13.5px] font-semibold transition-[background-color,color] duration-150 ${
                    modoPareamento === 'qr'
                      ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                      : 'text-[var(--muted-foreground)]'
                  }`}
                >
                  <QrCode size={15} />
                  <span>QR Code</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModoPareamento('codigo')}
                  className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[13.5px] font-semibold transition-[background-color,color] duration-150 ${
                    modoPareamento === 'codigo'
                      ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                      : 'text-[var(--muted-foreground)]'
                  }`}
                >
                  <Hash size={15} />
                  <span>Código numérico</span>
                </button>
              </div>

              {qrErro && (
                <div
                  className="mb-4 rounded-xl px-3.5 py-2.5 text-[13.5px]"
                  style={{ backgroundColor: 'var(--hd-amber-bg)', color: 'var(--hd-amber)' }}
                >
                  {qrErro}
                </div>
              )}

              {modoPareamento === 'qr' ? (
                <div className="flex flex-col items-center">
                  <div className="flex h-64 w-64 items-center justify-center rounded-2xl border border-[var(--border)] bg-white p-3">
                    {qrUrl ? (
                      <img src={qrUrl} alt={`QR Code da sessão ${sessaoQr}`} className="h-full w-full object-contain" />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-zinc-500">
                        <RefreshCw size={24} className="animate-spin" />
                        <span className="text-[13.5px]">Gerando QR Code...</span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => carregarQr(sessaoQr)}
                    disabled={qrCarregando}
                    className="mt-4 inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 text-[13.5px] font-medium text-[var(--foreground)]"
                  >
                    <RefreshCw size={14} className={qrCarregando ? 'animate-spin' : ''} />
                    <span>Atualizar QR agora</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={solicitarCodigoPareamento} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                      Número do WhatsApp (DDI + DDD + Número)
                    </label>
                    <input
                      type="text"
                      value={telefoneCodigo}
                      onChange={(e) => setTelefoneCodigo(e.target.value)}
                      placeholder="5511999999999"
                      required
                      className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--hd-ink-accent)]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pedindoCodigo}
                    className="h-10.5 w-full cursor-pointer rounded-xl text-[14px] font-semibold disabled:opacity-50"
                    style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
                  >
                    {pedindoCodigo ? 'Gerando código...' : 'Gerar Código de 8 Dígitos'}
                  </button>

                  {codigoGerado && (
                    <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-3">
                      <span className="text-xl font-extrabold tracking-[0.2em] text-[var(--foreground)]">
                        {codigoGerado}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(codigoGerado);
                          setCopiadoCodigo(true);
                          setTimeout(() => setCopiadoCodigo(false), 1800);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13.5px] font-medium text-[var(--hd-ink-accent)]"
                      >
                        {copiadoCodigo ? <Check size={15} /> : <Copy size={15} />}
                        <span>{copiadoCodigo ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                  )}
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sessaoPrint && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="hd-card w-full max-w-3xl p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[var(--foreground)]">Tela atual da sessão "{sessaoPrint}"</h3>
                <button
                  type="button"
                  onClick={() => setSessaoPrint(null)}
                  className="cursor-pointer rounded-lg p-1.5 text-[var(--hd-faint)] hover:bg-[var(--muted)]"
                >
                  <X size={18} />
                </button>
              </div>
              {printErro ? (
                <div className="rounded-xl p-4 text-[14px]" style={{ backgroundColor: 'var(--hd-rose-bg)', color: 'var(--hd-rose)' }}>
                  {printErro}
                </div>
              ) : printCarregando || !printUrl ? (
                <div className="flex h-72 items-center justify-center text-[14px] text-[var(--muted-foreground)]">
                  Capturando screenshot...
                </div>
              ) : (
                <img src={printUrl} alt="Screenshot da sessão" className="max-h-[70vh] w-full rounded-xl border border-[var(--border)] object-contain" />
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
