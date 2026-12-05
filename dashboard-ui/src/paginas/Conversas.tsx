import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  CheckCircle2,
  MessagesSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  Smartphone,
} from 'lucide-react';
import {
  type ChatMessageItem,
  type ChatOverviewItem,
  formatarChatId,
  formatarTelefoneLimpo,
  type SessionInfo,
  waha,
} from '../api';

const TIPO_ROTULO: Record<string, string> = {
  image: 'Imagem',
  video: 'Vídeo',
  ptt: 'Áudio',
  audio: 'Áudio',
  document: 'Documento',
  sticker: 'Figurinha',
  location: 'Localização',
  vcard: 'Contato',
  call_log: 'Ligação',
  notification_template: 'Notificação do WhatsApp',
  e2e_notification: 'Aviso de criptografia',
  gp2: 'Evento de grupo',
  revoked: 'Mensagem apagada',
};

function descreverMensagem(m?: ChatMessageItem | null): string {
  if (!m) return 'Sem mensagens recentes';
  const body = m.body?.trim();
  if (body) return body;
  const tipo = m._data?.type || '';
  if (TIPO_ROTULO[tipo]) return `[${TIPO_ROTULO[tipo]}]`;
  if (m.hasMedia) return '[Mídia]';
  return '[Mensagem]';
}

function formatarHora(ts?: number): string {
  if (!ts) return '';
  const d = new Date(ts * 1000);
  const hoje = new Date();
  const mesmoDia =
    d.getDate() === hoje.getDate() &&
    d.getMonth() === hoje.getMonth() &&
    d.getFullYear() === hoje.getFullYear();
  if (mesmoDia) {
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

function formatarRotuloChat(id: string): string {
  if (id.endsWith('@g.us')) return `Grupo (${id.split('@')[0]})`;
  if (id.endsWith('@c.us')) return `+${id.split('@')[0]}`;
  return id;
}

function iniciais(nome?: string | null, id?: string): string {
  const base = (nome || id || '?').replace(/^\+/, '').trim();
  const partes = base.split(/\s+/).filter(Boolean);
  if (partes.length >= 2) return (partes[0][0] + partes[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

export function Conversas({
  sessoes,
  sessaoInicial,
}: {
  sessoes: SessionInfo[];
  sessaoInicial?: string;
}) {
  const conectadas = useMemo(() => sessoes.filter((s) => s.status === 'WORKING'), [sessoes]);
  const [sessao, setSessao] = useState<string>(
    sessaoInicial && conectadas.some((s) => s.name === sessaoInicial)
      ? sessaoInicial
      : conectadas[0]?.name || ''
  );

  useEffect(() => {
    if (sessaoInicial && conectadas.some((s) => s.name === sessaoInicial)) {
      setSessao(sessaoInicial);
    } else if (!sessao && conectadas[0]) {
      setSessao(conectadas[0].name);
    }
  }, [sessaoInicial, conectadas, sessao]);

  const [chats, setChats] = useState<ChatOverviewItem[]>([]);
  const [carregandoChats, setCarregandoChats] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const [numeroAbrir, setNumeroAbrir] = useState('');
  const [abrindoNumero, setAbrindoNumero] = useState(false);

  const [chatAtivo, setChatAtivo] = useState<ChatOverviewItem | null>(null);
  const [mensagens, setMensagens] = useState<ChatMessageItem[]>([]);
  const [carregandoMsgs, setCarregandoMsgs] = useState(false);
  const [textoEnvio, setTextoEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  const listaMsgsRef = useRef<HTMLDivElement | null>(null);
  const inputEnvioRef = useRef<HTMLInputElement | null>(null);

  const rolarParaFinal = useCallback(() => {
    const el = listaMsgsRef.current;
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollTop = el.scrollHeight;
    });
  }, []);

  const carregarChats = useCallback(async (silencioso = false) => {
    if (!sessao) return;
    if (!silencioso) setCarregandoChats(true);
    try {
      const lista = await waha.getChatsOverview(sessao, 50);
      setChats(Array.isArray(lista) ? lista : []);
      if (!silencioso) setErro('');
    } catch (err) {
      if (!silencioso) {
        setErro((err as Error).message || 'Não foi possível carregar as conversas.');
      }
    } finally {
      if (!silencioso) setCarregandoChats(false);
    }
  }, [sessao]);

  const carregarMensagens = useCallback(
    async (chatId: string, silencioso = false) => {
      if (!sessao || !chatId) return;
      if (!silencioso) setCarregandoMsgs(true);
      try {
        const lista = await waha.getChatMessages(sessao, chatId, 60);
        const ordenadas = [...(Array.isArray(lista) ? lista : [])].sort(
          (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
        );
        setMensagens(ordenadas);
        if (!silencioso) {
          rolarParaFinal();
        }
      } catch (err) {
        if (!silencioso) {
          setErro((err as Error).message || 'Falha ao carregar mensagens deste chat.');
        }
      } finally {
        if (!silencioso) setCarregandoMsgs(false);
      }
    },
    [sessao, rolarParaFinal]
  );

  useEffect(() => {
    setChatAtivo(null);
    setMensagens([]);
    if (sessao) carregarChats(false);
  }, [sessao, carregarChats]);

  useEffect(() => {
    if (!chatAtivo || !sessao) return;
    setErro('');
    setMensagens([]);
    carregarMensagens(chatAtivo.id, false);
    const timer = setInterval(() => {
      carregarMensagens(chatAtivo.id, true);
      carregarChats(true);
    }, 5000);
    return () => clearInterval(timer);
  }, [chatAtivo?.id, sessao, carregarMensagens, carregarChats]);

  async function abrirPorNumero(e: FormEvent) {
    e.preventDefault();
    if (!sessao) return;
    const raw = numeroAbrir.trim();
    if (!raw) return;

    setErro('');
    setSucesso('');
    setAbrindoNumero(true);
    try {
      const digits = raw.replace(/\D/g, '');
      let chatId = formatarChatId(raw);
      if (digits && !raw.includes('@')) {
        try {
          const check = await waha.checkNumberStatus(sessao, digits);
          if (check?.chatId) {
            chatId = check.chatId;
          }
          if (check && check.numberExists === false) {
            setErro(`O número +${digits} não possui WhatsApp ativo.`);
            setAbrindoNumero(false);
            return;
          }
        } catch {
          // Segue com formato @c.us
        }
      }

      const existente =
        chats.find((c) => c.id === chatId) ||
        (digits ? chats.find((c) => c.id.startsWith(digits) || (c.name || '').replace(/\D/g, '').endsWith(digits)) : undefined);

      const alvo: ChatOverviewItem = existente || {
        id: chatId,
        name: digits ? `+${digits}` : chatId,
        picture: null,
        lastMessage: null,
      };

      if (!existente) {
        setChats((prev) => [alvo, ...prev]);
      }
      setChatAtivo(alvo);
      setNumeroAbrir('');
      setTimeout(() => inputEnvioRef.current?.focus(), 100);
    } finally {
      setAbrindoNumero(false);
    }
  }

  async function enviarMensagem(e: FormEvent) {
    e.preventDefault();
    if (!sessao || !chatAtivo || !textoEnvio.trim()) return;
    const texto = textoEnvio.trim();
    setTextoEnvio('');
    setEnviando(true);
    setErro('');
    const cid = chatAtivo.id;
    const tempId = `local_${Date.now()}`;
    setMensagens((prev) => [
      ...prev,
      {
        id: tempId,
        timestamp: Math.floor(Date.now() / 1000),
        from: sessao,
        fromMe: true,
        to: cid,
        body: texto,
        ack: 0,
      },
    ]);
    rolarParaFinal();
    try {
      await waha.sendText({ session: sessao, chatId: cid, text: texto });
      setTimeout(() => {
        carregarMensagens(cid, true);
        carregarChats(true);
      }, 900);
    } catch (err) {
      setTextoEnvio(texto);
      setErro((err as Error).message || 'Não foi possível enviar a mensagem.');
    } finally {
      setEnviando(false);
      inputEnvioRef.current?.focus();
    }
  }

  const chatsFiltrados = useMemo(() => {
    const q = filtro.trim().toLowerCase();
    if (!q) return chats;
    return chats.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        descreverMensagem(c.lastMessage).toLowerCase().includes(q)
    );
  }, [chats, filtro]);

  if (conectadas.length === 0) {
    return (
      <div className="hd-card flex flex-col items-center justify-center px-6 py-16 text-center">
        <div
          className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ backgroundColor: 'var(--hd-soft)', color: 'var(--hd-ink-accent)' }}
        >
          <Smartphone size={26} />
        </div>
        <h2 className="text-lg font-bold text-[var(--foreground)]">Nenhuma sessão conectada</h2>
        <p className="mt-1.5 max-w-md text-[14px] text-[var(--muted-foreground)]">
          Conecte um número na aba Sessões WhatsApp para listar conversas, abrir chats por número e responder mensagens.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="hd-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="conv-sessao" className="text-[13.5px] font-semibold text-[var(--foreground)]">
            Número conectado:
          </label>
          <select
            id="conv-sessao"
            value={sessao}
            onChange={(e) => setSessao(e.target.value)}
            className="h-10 rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3 text-[14px] font-medium text-[var(--foreground)] outline-none focus:border-[var(--hd-ink-accent)]"
          >
            {conectadas.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name}
                {s.me?.pushName ? ` · ${s.me.pushName}` : ''}
                {s.me?.id ? ` (${formatarTelefoneLimpo(s.me.id)})` : ''}
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={abrirPorNumero} className="flex w-full gap-2 lg:w-auto">
          <div className="relative flex-1 lg:w-72">
            <Phone
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--hd-faint)]"
            />
            <input
              type="text"
              value={numeroAbrir}
              onChange={(e) => setNumeroAbrir(e.target.value)}
              placeholder="Abrir conversa por número (5511...)"
              className="h-10 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] pl-9.5 pr-3 text-[14px] text-[var(--foreground)] placeholder:text-[var(--hd-faint)] outline-none focus:border-[var(--hd-ink-accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={abrindoNumero || !numeroAbrir.trim()}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-4 text-[13.5px] font-semibold transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
          >
            <MessagesSquare size={15} />
            <span>{abrindoNumero ? 'Abrindo...' : 'Abrir'}</span>
          </button>
        </form>
      </section>

      {erro && (
        <div
          role="alert"
          className="rounded-xl px-4 py-2.5 text-[13.5px]"
          style={{ backgroundColor: 'var(--hd-rose-bg)', color: 'var(--hd-rose)' }}
        >
          {erro}
        </div>
      )}

      {sucesso && (
        <div
          className="rounded-xl px-4 py-2.5 text-[13.5px]"
          style={{ backgroundColor: 'var(--hd-good-bg)', color: 'var(--hd-good)' }}
        >
          {sucesso}
        </div>
      )}

      {/* Caixa de conversas com altura travada em ambas as colunas */}
      <section className="hd-card grid h-[calc(100svh-16.5rem)] min-h-[500px] max-h-[760px] grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden lg:grid-cols-12">
        <aside
          className={`flex h-full min-h-0 flex-col overflow-hidden border-b border-[var(--border)] lg:col-span-4 lg:border-b-0 lg:border-r ${
            chatAtivo ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex shrink-0 items-center gap-2 border-b border-[var(--border)] p-3">
            <div className="relative flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--hd-faint)]"
              />
              <input
                type="text"
                value={filtro}
                onChange={(e) => setFiltro(e.target.value)}
                placeholder="Buscar conversa ou número..."
                className="h-9.5 w-full rounded-xl border border-[var(--border)] bg-[var(--muted)] pl-9 pr-3 text-[13.5px] text-[var(--foreground)] placeholder:text-[var(--hd-faint)] outline-none focus:border-[var(--hd-ink-accent)]"
              />
            </div>
            <button
              type="button"
              onClick={() => carregarChats(false)}
              title="Atualizar conversas"
              className="flex h-9.5 w-9.5 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)] hover:border-[var(--hd-hair-strong)]"
            >
              <RefreshCw size={15} className={carregandoChats ? 'animate-spin' : ''} />
            </button>
          </div>

          <div className="hd-scroll min-h-0 flex-1 divide-y divide-[var(--border)] overflow-y-auto">
            {carregandoChats && chats.length === 0 ? (
              <div className="p-6 text-center text-[14px] text-[var(--muted-foreground)]">
                Carregando conversas...
              </div>
            ) : chatsFiltrados.length === 0 ? (
              <div className="p-6 text-center text-[14px] text-[var(--muted-foreground)]">
                Nenhuma conversa encontrada. Use o campo acima para abrir qualquer número.
              </div>
            ) : (
              chatsFiltrados.map((c) => {
                const selecionado = chatAtivo?.id === c.id;
                const titulo = c.name?.trim() || formatarRotuloChat(c.id);
                const ultima = c.lastMessage
                  ? `${c.lastMessage.fromMe ? 'Você: ' : ''}${descreverMensagem(c.lastMessage)}`
                  : 'Sem mensagens recentes';

                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChatAtivo(c)}
                    className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-[background-color] duration-150 ${
                      selecionado ? 'bg-[var(--hd-soft)]' : 'hover:bg-[var(--muted)]'
                    }`}
                  >
                    {c.picture ? (
                      <img
                        src={c.picture}
                        alt={titulo}
                        className="h-10 w-10 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
                        style={{
                          backgroundColor: 'color-mix(in srgb, var(--hd-a400) 20%, transparent)',
                          color: 'var(--hd-ink-accent)',
                        }}
                      >
                        {iniciais(c.name, c.id)}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14px] font-semibold text-[var(--foreground)]">
                          {titulo}
                        </span>
                        <span className="shrink-0 text-[12.5px] text-[var(--hd-faint)]">
                          {formatarHora(c.lastMessage?.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[13px] text-[var(--muted-foreground)]">
                        {ultima}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <div
          className={`flex h-full min-h-0 flex-col overflow-hidden lg:col-span-8 ${
            chatAtivo ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {!chatAtivo ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{ backgroundColor: 'var(--hd-soft)', color: 'var(--hd-ink-accent)' }}
              >
                <MessagesSquare size={22} />
              </div>
              <h3 className="text-base font-bold text-[var(--foreground)]">Selecione uma conversa</h3>
              <p className="mt-1 max-w-sm text-[14px] text-[var(--muted-foreground)]">
                Escolha um contato à esquerda para visualizar o histórico ou digite um número no topo para iniciar na hora.
              </p>
            </div>
          ) : (
            <>
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setChatAtivo(null)}
                    className="cursor-pointer rounded-lg p-1.5 text-[var(--muted-foreground)] hover:bg-[var(--muted)] lg:hidden"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  {chatAtivo.picture ? (
                    <img
                      src={chatAtivo.picture}
                      alt={chatAtivo.name || chatAtivo.id}
                      className="h-9.5 w-9.5 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full text-[13px] font-bold"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--hd-a400) 20%, transparent)',
                        color: 'var(--hd-ink-accent)',
                      }}
                    >
                      {iniciais(chatAtivo.name, chatAtivo.id)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-[14.5px] font-bold text-[var(--foreground)]">
                      {chatAtivo.name?.trim() || formatarRotuloChat(chatAtivo.id)}
                    </div>
                    <div className="truncate text-[12.5px] text-[var(--hd-faint)]">{chatAtivo.id}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await waha.readChatMessages(sessao, chatAtivo.id).catch(() => {});
                      setSucesso('Conversa marcada como lida.');
                      setTimeout(() => setSucesso(''), 2000);
                    }}
                    className="hidden h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 text-[13px] font-medium text-[var(--foreground)] hover:border-[var(--hd-hair-strong)] sm:inline-flex"
                  >
                    <CheckCircle2 size={14} />
                    <span>Marcar lida</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => carregarMensagens(chatAtivo.id, false)}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--muted)] text-[var(--foreground)] hover:border-[var(--hd-hair-strong)]"
                    title="Atualizar mensagens"
                  >
                    <RefreshCw size={15} className={carregandoMsgs ? 'animate-spin' : ''} />
                  </button>
                </div>
              </div>

              <div
                ref={listaMsgsRef}
                className="hd-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-[var(--background)]/45 p-4"
              >
                {carregandoMsgs && mensagens.length === 0 ? (
                  <div className="py-12 text-center text-[14px] text-[var(--muted-foreground)]">
                    Carregando mensagens...
                  </div>
                ) : mensagens.length === 0 ? (
                  <div className="py-12 text-center text-[14px] text-[var(--muted-foreground)]">
                    Nenhuma mensagem encontrada neste chat. Envie uma mensagem abaixo para iniciar.
                  </div>
                ) : (
                  mensagens.map((m) => (
                    <div
                      key={m.id}
                      className={`flex ${m.fromMe ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed shadow-xs ${
                          m.fromMe
                            ? 'rounded-br-sm'
                            : 'rounded-bl-sm border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]'
                        }`}
                        style={
                          m.fromMe
                            ? { backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }
                            : undefined
                        }
                      >
                        <p className="whitespace-pre-wrap break-words">{descreverMensagem(m)}</p>
                        <div
                          className={`mt-1 flex items-center justify-end gap-1 text-[11.5px] ${
                            m.fromMe ? 'opacity-80' : 'text-[var(--hd-faint)]'
                          }`}
                        >
                          <span>{formatarHora(m.timestamp)}</span>
                          {m.fromMe && (
                            (m.ack || 0) >= 3 ? (
                              <CheckCheck size={13} />
                            ) : (m.ack || 0) >= 2 ? (
                              <CheckCheck size={13} className="opacity-70" />
                            ) : (
                              <Check size={13} className="opacity-70" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <form
                onSubmit={enviarMensagem}
                className="flex shrink-0 items-center gap-2 border-t border-[var(--border)] bg-[var(--card)] p-3"
              >
                <input
                  ref={inputEnvioRef}
                  type="text"
                  value={textoEnvio}
                  onChange={(e) => setTextoEnvio(e.target.value)}
                  placeholder={`Mensagem para ${chatAtivo.name?.trim() || formatarRotuloChat(chatAtivo.id)}...`}
                  className="h-11 flex-1 rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--hd-faint)] outline-none focus:border-[var(--hd-ink-accent)]"
                />
                <button
                  type="submit"
                  disabled={enviando || !textoEnvio.trim()}
                  className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 text-[14px] font-semibold transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                  style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
                >
                  <Send size={15} />
                  <span className="hidden sm:inline">{enviando ? 'Enviando...' : 'Enviar'}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
