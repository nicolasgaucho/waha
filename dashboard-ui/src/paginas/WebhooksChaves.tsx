import { FormEvent, useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Plus, Save, Trash2, Webhook } from 'lucide-react';
import { type ApiKeyItem, type SessionInfo, waha } from '../api';

const TODOS_EVENTOS = [
  { id: 'message', rotulo: 'Mensagens recebidas (message)' },
  { id: 'message.any', rotulo: 'Todas as mensagens (message.any)' },
  { id: 'message.ack', rotulo: 'Confirmação de leitura/entrega (message.ack)' },
  { id: 'session.status', rotulo: 'Mudança de status da sessão (session.status)' },
  { id: 'group.v2.join', rotulo: 'Entradas em grupos (group.v2.join)' },
];

export function WebhooksChaves({
  sessoes,
  aoAtualizar,
}: {
  sessoes: SessionInfo[];
  aoAtualizar: () => Promise<void>;
}) {
  const [sessaoSel, setSessaoSel] = useState(sessoes[0]?.name || '');
  const atual = sessoes.find((s) => s.name === sessaoSel) || sessoes[0] || null;
  const hookAtual = atual?.config?.webhooks?.[0];

  const [urlHook, setUrlHook] = useState(hookAtual?.url || '');
  const [eventos, setEventos] = useState<string[]>(hookAtual?.events || ['message', 'session.status']);
  const [salvandoHook, setSalvandoHook] = useState(false);
  const [msgHook, setMsgHook] = useState('');
  const [erroHook, setErroHook] = useState('');

  const [chaves, setChaves] = useState<ApiKeyItem[]>([]);
  const [chavesErro, setChavesErro] = useState('');
  const [criandoChave, setCriandoChave] = useState(false);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  useEffect(() => {
    if (!atual) return;
    setSessaoSel(atual.name);
    const h = atual.config?.webhooks?.[0];
    setUrlHook(h?.url || '');
    setEventos(h?.events && h.events.length > 0 ? h.events : ['message', 'session.status']);
  }, [atual?.name]);

  async function carregarChaves() {
    setChavesErro('');
    try {
      const list = await waha.listKeys();
      setChaves(list);
    } catch (err) {
      setChavesErro((err as Error).message || 'Listagem de chaves indisponível.');
    }
  }

  useEffect(() => {
    carregarChaves();
  }, []);

  function alternarEvento(id: string) {
    setEventos((prev) => (prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]));
  }

  async function salvarWebhook(e: FormEvent) {
    e.preventDefault();
    if (!atual) return;
    setErroHook('');
    setMsgHook('');
    setSalvandoHook(true);
    try {
      const nextWebhooks = urlHook.trim()
        ? [{ url: urlHook.trim(), events: eventos.length > 0 ? eventos : ['message'] }]
        : [];
      await waha.updateSession(atual.name, {
        ...(atual.config || {}),
        webhooks: nextWebhooks,
      });
      await aoAtualizar();
      setMsgHook(urlHook.trim() ? 'Webhook salvo com sucesso.' : 'Webhook removido da sessão.');
    } catch (err) {
      setErroHook((err as Error).message || 'Falha ao atualizar webhook.');
    } finally {
      setSalvandoHook(false);
    }
  }

  async function gerarChave(escopoSessao: string | null) {
    setCriandoChave(true);
    setChavesErro('');
    try {
      await waha.createKey({
        isAdmin: escopoSessao === null,
        session: escopoSessao,
        isActive: true,
      });
      await carregarChaves();
    } catch (err) {
      setChavesErro((err as Error).message || 'Falha ao criar chave de API.');
    } finally {
      setCriandoChave(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section className="hd-card p-6">
        <div className="mb-5 flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--hd-soft)', color: 'var(--hd-ink-accent)' }}
          >
            <Webhook size={19} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--foreground)]">Webhooks por Sessão</h2>
            <p className="text-[13.5px] text-[var(--muted-foreground)]">
              Receba mensagens e mudanças de status em tempo real no seu sistema ou n8n.
            </p>
          </div>
        </div>

        {sessoes.length === 0 ? (
          <p className="text-[14px] text-[var(--muted-foreground)]">Crie uma sessão primeiro para configurar webhooks.</p>
        ) : (
          <form onSubmit={salvarWebhook} className="space-y-4">
            <div>
              <label htmlFor="wh-sessao" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                Sessão selecionada
              </label>
              <select
                id="wh-sessao"
                value={atual?.name || ''}
                onChange={(e) => {
                  const s = sessoes.find((item) => item.name === e.target.value);
                  setSessaoSel(e.target.value);
                  const h = s?.config?.webhooks?.[0];
                  setUrlHook(h?.url || '');
                  setEventos(h?.events && h.events.length > 0 ? h.events : ['message', 'session.status']);
                  setMsgHook('');
                  setErroHook('');
                }}
                className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--hd-ink-accent)]"
              >
                {sessoes.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="wh-url" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                Endpoint de destino (deixe vazio para desativar)
              </label>
              <input
                id="wh-url"
                type="url"
                value={urlHook}
                onChange={(e) => setUrlHook(e.target.value)}
                placeholder="https://seu-backend.com/webhook/waha"
                className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--hd-ink-accent)]"
              />
            </div>

            <div>
              <div className="mb-2 text-[13.5px] font-semibold text-[var(--foreground)]">Eventos assinados</div>
              <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--muted)] p-3.5">
                {TODOS_EVENTOS.map((ev) => (
                  <label key={ev.id} className="flex cursor-pointer items-center gap-2.5 text-[13.5px] text-[var(--foreground)]">
                    <input
                      type="checkbox"
                      checked={eventos.includes(ev.id)}
                      onChange={() => alternarEvento(ev.id)}
                      className="h-4 w-4 rounded accent-[var(--hd-a700)]"
                    />
                    <span>{ev.rotulo}</span>
                  </label>
                ))}
              </div>
            </div>

            {erroHook && (
              <div className="rounded-xl px-3.5 py-2 text-[13.5px]" style={{ backgroundColor: 'var(--hd-rose-bg)', color: 'var(--hd-rose)' }}>
                {erroHook}
              </div>
            )}
            {msgHook && (
              <div className="rounded-xl px-3.5 py-2 text-[13.5px]" style={{ backgroundColor: 'var(--hd-good-bg)', color: 'var(--hd-good)' }}>
                {msgHook}
              </div>
            )}

            <button
              type="submit"
              disabled={salvandoHook}
              className="inline-flex h-10.5 cursor-pointer items-center gap-2 rounded-xl px-5 text-[14px] font-semibold disabled:opacity-50"
              style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
            >
              <Save size={15} />
              <span>{salvandoHook ? 'Salvando...' : 'Salvar Webhook'}</span>
            </button>
          </form>
        )}
      </section>

      <section className="hd-card p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--hd-soft)', color: 'var(--hd-ink-accent)' }}
            >
              <KeyRound size={19} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--foreground)]">Chaves de API</h2>
              <p className="text-[13.5px] text-[var(--muted-foreground)]">
                Gerencie tokens adicionais além da chave mestra do servidor.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={criandoChave}
            onClick={() => gerarChave(null)}
            className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-[13.5px] font-semibold disabled:opacity-50"
            style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
          >
            <Plus size={15} />
            <span>{criandoChave ? 'Gerando...' : 'Nova Chave Admin'}</span>
          </button>
        </div>

        {chavesErro && (
          <div className="mb-4 rounded-xl px-3.5 py-2.5 text-[13.5px]" style={{ backgroundColor: 'var(--hd-amber-bg)', color: 'var(--hd-amber)' }}>
            {chavesErro}
          </div>
        )}

        {chaves.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-[14px] text-[var(--muted-foreground)]">
            Nenhuma chave dinâmica cadastrada. A autenticação principal via <code>WAHA_API_KEY</code> continua ativa.
          </div>
        ) : (
          <div className="space-y-2.5">
            {chaves.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="truncate font-mono text-[13px] font-semibold text-[var(--foreground)]">
                    {k.key}
                  </div>
                  <div className="text-[13px] text-[var(--hd-faint)]">
                    {k.isAdmin ? 'Acesso Admin total' : `Sessão: ${k.session || 'todas'}`}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(k.key);
                      setCopiadoId(k.id);
                      setTimeout(() => setCopiadoId(null), 1800);
                    }}
                    className="cursor-pointer rounded-lg p-2 text-[var(--hd-ink-accent)] hover:bg-[var(--card)]"
                    title="Copiar chave"
                  >
                    {copiadoId === k.id ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (confirm('Revogar esta chave de API?')) {
                        await waha.deleteKey(k.id);
                        carregarChaves();
                      }
                    }}
                    className="cursor-pointer rounded-lg p-2 text-[var(--hd-faint)] hover:bg-[var(--hd-rose-bg)] hover:text-[var(--hd-rose)]"
                    title="Revogar chave"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
