import { FormEvent, useEffect, useState } from 'react';
import { Check, CheckCircle2, Copy, Image as ImageIcon, MessageSquare, Search, Send } from 'lucide-react';
import { formatarChatId, obterChave, type SessionInfo, waha } from '../api';

type ModoEnvio = 'texto' | 'imagem' | 'verificar';

export function Playground({
  sessoes,
  sessaoInicial,
}: {
  sessoes: SessionInfo[];
  sessaoInicial?: string;
}) {
  const ativas = sessoes.filter((s) => s.status === 'WORKING');
  const opcoes = ativas.length > 0 ? ativas : sessoes;

  const [sessao, setSessao] = useState(sessaoInicial || opcoes[0]?.name || 'default');

  useEffect(() => {
    if (sessaoInicial) {
      setSessao(sessaoInicial);
    } else if (!sessao && opcoes[0]) {
      setSessao(opcoes[0].name);
    }
  }, [sessaoInicial, opcoes]);
  const [modo, setModo] = useState<ModoEnvio>('texto');
  const [telefone, setTelefone] = useState('');
  const [texto, setTexto] = useState('Olá! Mensagem enviada pelo CONNECT API.');
  const [imagemUrl, setImagemUrl] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState<unknown>(null);
  const [copiadoCurl, setCopiadoCurl] = useState(false);

  const chatId = formatarChatId(telefone);
  const baseUrl = window.location.origin;

  const curlExemplo =
    modo === 'texto'
      ? `curl -X POST "${baseUrl}/api/sendText" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Api-Key: ${obterChave() || 'SUA_CHAVE'}" \\\n  -d '${JSON.stringify({ session: sessao, chatId: chatId || '5511999999999@c.us', text: texto })}'`
      : modo === 'imagem'
      ? `curl -X POST "${baseUrl}/api/sendImage" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Api-Key: ${obterChave() || 'SUA_CHAVE'}" \\\n  -d '${JSON.stringify({ session: sessao, chatId: chatId || '5511999999999@c.us', file: { url: imagemUrl || 'https://exemplo.com/imagem.jpg' }, caption: texto })}'`
      : `curl "${baseUrl}/api/checkNumberStatus?phone=${telefone.replace(/\D/g, '') || '5511999999999'}&session=${sessao}" \\\n  -H "X-Api-Key: ${obterChave() || 'SUA_CHAVE'}"`;

  async function disparar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setResultado(null);
    setEnviando(true);
    try {
      let targetId = chatId;
      if (modo !== 'verificar' && !telefone.includes('@')) {
        const digits = telefone.replace(/\D/g, '');
        if (digits) {
          try {
            const check = await waha.checkNumberStatus(sessao, digits);
            if (check?.chatId) targetId = check.chatId;
          } catch {
            // Segue com @c.us
          }
        }
      }
      if (modo === 'texto') {
        const res = await waha.sendText({ session: sessao, chatId: targetId, text: texto });
        setResultado(res);
      } else if (modo === 'imagem') {
        const res = await waha.sendImage({
          session: sessao,
          chatId: targetId,
          file: { url: imagemUrl.trim() },
          caption: texto,
        });
        setResultado(res);
      } else {
        const res = await waha.checkNumberStatus(sessao, telefone.replace(/\D/g, '') || telefone);
        setResultado(res);
      }
    } catch (err) {
      setErro((err as Error).message || 'Falha ao executar requisição.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <section className="hd-card p-6 lg:col-span-7">
        <div className="mb-5">
          <h2 className="text-xl font-bold tracking-tight text-[var(--foreground)]">Testar Envio & Validação</h2>
          <p className="mt-1 text-[14px] text-[var(--muted-foreground)]">
            Dispare mensagens reais ou verifique se um número possui WhatsApp usando uma sessão conectada.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-3 rounded-xl bg-[var(--muted)] p-1">
          {[
            { id: 'texto' as const, rotulo: 'Texto', icone: MessageSquare },
            { id: 'imagem' as const, rotulo: 'Imagem URL', icone: ImageIcon },
            { id: 'verificar' as const, rotulo: 'Verificar Número', icone: Search },
          ].map((item) => {
            const Icone = item.icone;
            const ativo = modo === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setModo(item.id);
                  setErro('');
                  setResultado(null);
                }}
                className={`flex h-9.5 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-[13.5px] font-semibold transition-[background-color,color] duration-150 ${
                  ativo
                    ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                <Icone size={15} />
                <span>{item.rotulo}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={disparar} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pg-sessao" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                Sessão
              </label>
              <select
                id="pg-sessao"
                value={sessao}
                onChange={(e) => setSessao(e.target.value)}
                className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--hd-ink-accent)]"
              >
                {opcoes.length === 0 ? (
                  <option value="default">default (crie uma sessão primeiro)</option>
                ) : (
                  opcoes.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name} ({s.status === 'WORKING' ? 'Conectado' : s.status})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label htmlFor="pg-telefone" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                Número ou Chat ID
              </label>
              <input
                id="pg-telefone"
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="5511999999999"
                required
                className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] placeholder:text-[var(--hd-faint)] outline-none focus:border-[var(--hd-ink-accent)]"
              />
            </div>
          </div>

          {modo === 'imagem' && (
            <div>
              <label htmlFor="pg-imagem" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                URL pública da imagem
              </label>
              <input
                id="pg-imagem"
                type="url"
                value={imagemUrl}
                onChange={(e) => setImagemUrl(e.target.value)}
                placeholder="https://exemplo.com/foto.png"
                required
                className="h-11 w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] px-3.5 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--hd-ink-accent)]"
              />
            </div>
          )}

          {modo !== 'verificar' && (
            <div>
              <label htmlFor="pg-texto" className="mb-1.5 block text-[13.5px] font-semibold text-[var(--foreground)]">
                {modo === 'imagem' ? 'Legenda (opcional)' : 'Mensagem'}
              </label>
              <textarea
                id="pg-texto"
                rows={4}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                required={modo === 'texto'}
                className="w-full rounded-xl border border-[var(--hd-hair-strong)] bg-[var(--muted)] p-3.5 text-[14px] text-[var(--foreground)] outline-none focus:border-[var(--hd-ink-accent)]"
              />
            </div>
          )}

          {erro && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-2.5 text-[13.5px]"
              style={{ backgroundColor: 'var(--hd-rose-bg)', color: 'var(--hd-rose)' }}
            >
              {erro}
            </div>
          )}

          <button
            type="submit"
            disabled={enviando || opcoes.length === 0}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-5 text-[14px] font-semibold transition-[opacity] duration-150 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
          >
            <Send size={15} />
            <span>
              {enviando
                ? 'Executando...'
                : modo === 'verificar'
                ? 'Verificar Número'
                : 'Enviar Agora'}
            </span>
          </button>
        </form>
      </section>

      <aside className="space-y-4 lg:col-span-5">
        <div className="hd-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-[var(--foreground)]">Exemplo cURL</h3>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(curlExemplo);
                setCopiadoCurl(true);
                setTimeout(() => setCopiadoCurl(false), 1800);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13.5px] font-semibold text-[var(--hd-ink-accent)] hover:bg-[var(--hd-soft)]"
            >
              {copiadoCurl ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiadoCurl ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
          <pre className="hd-scroll overflow-x-auto rounded-xl bg-[#111516] p-3.5 text-[12.5px] leading-relaxed text-zinc-200">
            <code>{curlExemplo}</code>
          </pre>
        </div>

        {resultado !== null && (
          <div className="hd-card p-5">
            <div className="mb-2.5 flex items-center gap-2 text-[14px] font-bold" style={{ color: 'var(--hd-good)' }}>
              <CheckCircle2 size={17} />
              <span>Resposta da API</span>
            </div>
            <pre className="hd-scroll max-h-72 overflow-auto rounded-xl bg-[#111516] p-3.5 text-[12.5px] leading-relaxed text-emerald-300">
              <code>{JSON.stringify(resultado, null, 2)}</code>
            </pre>
          </div>
        )}
      </aside>
    </div>
  );
}
