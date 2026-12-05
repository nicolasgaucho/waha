import { useEffect, useState } from 'react';
import { BookOpen, Check, Copy, ExternalLink, RotateCw, Server } from 'lucide-react';
import { obterChave, type ServerStatus, type SessionInfo, type VersionInfo, waha } from '../api';

type Linguagem = 'curl' | 'node' | 'python';

export function Integracao({
  sessoes,
  versao,
}: {
  sessoes: SessionInfo[];
  versao: VersionInfo | null;
}) {
  const [lang, setLang] = useState<Linguagem>('curl');
  const [copiadoUrl, setCopiadoUrl] = useState(false);
  const [copiadoCodigo, setCopiadoCodigo] = useState(false);
  const [statusSrv, setStatusSrv] = useState<ServerStatus | null>(null);
  const [reiniciando, setReiniciando] = useState(false);

  const baseUrl = window.location.origin;
  const apiKey = obterChave() || 'SUA_CHAVE_API';
  const sessaoExemplo = sessoes.find((s) => s.status === 'WORKING')?.name || sessoes[0]?.name || 'default';

  useEffect(() => {
    waha.serverStatus().then(setStatusSrv).catch(() => {});
  }, []);

  const snippets: Record<Linguagem, string> = {
    curl: `curl -X POST "${baseUrl}/api/sendText" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Api-Key: ${apiKey}" \\\n  -d '{\n    "session": "${sessaoExemplo}",\n    "chatId": "5511999999999@c.us",\n    "text": "Olá pelo CONNECT API!"\n  }'`,
    node: `const resp = await fetch('${baseUrl}/api/sendText', {\n  method: 'POST',\n  headers: {\n    'Content-Type': 'application/json',\n    'X-Api-Key': '${apiKey}',\n  },\n  body: JSON.stringify({\n    session: '${sessaoExemplo}',\n    chatId: '5511999999999@c.us',\n    text: 'Olá pelo CONNECT API!',\n  }),\n});\nconst dados = await resp.json();\nconsole.log(dados);`,
    python: `import requests\n\nresp = requests.post(\n    "${baseUrl}/api/sendText",\n    headers={"X-Api-Key": "${apiKey}"},\n    json={\n        "session": "${sessaoExemplo}",\n        "chatId": "5511999999999@c.us",\n        "text": "Olá pelo CONNECT API!",\n    },\n)\nprint(resp.json())`,
  };

  function formatarUptime(ms?: number): string {
    if (!ms) return '-';
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="hd-card p-6 lg:col-span-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--hd-soft)', color: 'var(--hd-ink-accent)' }}
              >
                <BookOpen size={19} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--foreground)]">Integração Rápida via API REST</h2>
                <p className="text-[13.5px] text-[var(--muted-foreground)]">
                  Copie e cole no seu sistema, bot de atendimento, Typebot ou fluxo n8n.
                </p>
              </div>
            </div>

            <a
              href="/swagger"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 text-[13.5px] font-semibold text-[var(--foreground)] transition-[border-color] duration-150 hover:border-[var(--hd-hair-strong)]"
            >
              <span>Abrir Swagger OpenAPI</span>
              <ExternalLink size={14} />
            </a>
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--muted)] px-4 py-3">
            <div className="min-w-0">
              <div className="text-[13px] text-[var(--hd-faint)]">Base URL da API</div>
              <div className="truncate font-mono text-[14px] font-semibold text-[var(--foreground)]">{baseUrl}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(baseUrl);
                setCopiadoUrl(true);
                setTimeout(() => setCopiadoUrl(false), 1800);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-[13.5px] font-semibold"
              style={{ backgroundColor: 'var(--hd-a700)', color: 'var(--hd-on)' }}
            >
              {copiadoUrl ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiadoUrl ? 'Copiado' : 'Copiar URL'}</span>
            </button>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-3 rounded-xl bg-[var(--muted)] p-1">
              {[
                { id: 'curl' as const, rotulo: 'cURL' },
                { id: 'node' as const, rotulo: 'Node.js' },
                { id: 'python' as const, rotulo: 'Python' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLang(t.id)}
                  className={`h-8.5 cursor-pointer rounded-lg px-3.5 text-[13.5px] font-semibold transition-[background-color,color] duration-150 ${
                    lang === t.id
                      ? 'bg-[var(--card)] text-[var(--foreground)] shadow-sm'
                      : 'text-[var(--muted-foreground)]'
                  }`}
                >
                  {t.rotulo}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(snippets[lang]);
                setCopiadoCodigo(true);
                setTimeout(() => setCopiadoCodigo(false), 1800);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13.5px] font-semibold text-[var(--hd-ink-accent)] hover:bg-[var(--hd-soft)]"
            >
              {copiadoCodigo ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiadoCodigo ? 'Código copiado' : 'Copiar código'}</span>
            </button>
          </div>

          <pre className="hd-scroll overflow-x-auto rounded-xl bg-[#111516] p-4 text-[13px] leading-relaxed text-zinc-100">
            <code>{snippets[lang]}</code>
          </pre>
        </section>

        <aside className="hd-card flex flex-col justify-between p-6 lg:col-span-4">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--hd-soft)', color: 'var(--hd-ink-accent)' }}
              >
                <Server size={19} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[var(--foreground)]">Servidor WAHA</h3>
                <p className="text-[13.5px] text-[var(--muted-foreground)]">Estado atual do container</p>
              </div>
            </div>

            <dl className="divide-y divide-[var(--border)] text-[14px]">
              <div className="flex justify-between py-3">
                <dt className="text-[var(--muted-foreground)]">Versão</dt>
                <dd className="font-semibold text-[var(--foreground)]">{versao?.version || '-'}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-[var(--muted-foreground)]">Engine padrão</dt>
                <dd className="font-semibold text-[var(--foreground)]">{versao?.engine || '-'}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-[var(--muted-foreground)]">Edição</dt>
                <dd className="font-semibold text-[var(--foreground)]">{versao?.tier || 'CORE'}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-[var(--muted-foreground)]">Plataforma</dt>
                <dd className="font-semibold text-[var(--foreground)]">{versao?.platform || '-'}</dd>
              </div>
              <div className="flex justify-between py-3">
                <dt className="text-[var(--muted-foreground)]">Tempo ativo</dt>
                <dd className="font-semibold text-[var(--foreground)]">{formatarUptime(statusSrv?.uptime)}</dd>
              </div>
            </dl>
          </div>

          <button
            type="button"
            disabled={reiniciando}
            onClick={async () => {
              if (!confirm('Reiniciar o servidor CONNECT API? As sessões marcadas serão reabertas automaticamente.')) return;
              setReiniciando(true);
              try {
                await waha.restartServer();
              } finally {
                setTimeout(() => setReiniciando(false), 5000);
              }
            }}
            className="mt-6 flex h-10.5 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--muted)] text-[14px] font-semibold text-[var(--foreground)] transition-[border-color] duration-150 hover:border-[var(--hd-hair-strong)] disabled:opacity-50"
          >
            <RotateCw size={15} className={reiniciando ? 'animate-spin' : ''} />
            <span>{reiniciando ? 'Reiniciando servidor...' : 'Reiniciar Servidor'}</span>
          </button>
        </aside>
      </div>
    </div>
  );
}
