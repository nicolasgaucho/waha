const STORAGE_KEY = 'connectapi.apikey';

export type SessionStatus = 'STOPPED' | 'STARTING' | 'SCAN_QR_CODE' | 'WORKING' | 'FAILED';

export interface WebhookConfig {
  url: string;
  events: string[];
  retries?: { delaySeconds?: number; attempts?: number; policy?: string } | null;
  customHeaders?: { name: string; value: string }[] | null;
}

export interface SessionConfig {
  webhooks?: WebhookConfig[];
  metadata?: Record<string, string>;
  debug?: boolean;
  client?: { deviceName?: string; browserName?: string };
  [k: string]: unknown;
}

export interface SessionInfo {
  name: string;
  status: SessionStatus;
  config?: SessionConfig;
  me?: { id?: string; pushName?: string } | null;
  engine?: { engine?: string } | null;
}

export interface VersionInfo {
  version: string;
  engine: string;
  tier: string;
  browser?: string | null;
  platform?: string;
}

export interface ServerStatus {
  startTimestamp: number;
  uptime: number;
  worker?: { id?: string | null };
}


export interface ChatMessageItem {
  id: string;
  timestamp: number;
  from: string;
  fromMe: boolean;
  to?: string;
  body?: string | null;
  hasMedia?: boolean;
  ack?: number | null;
  ackName?: string | null;
  _data?: { type?: string; notifyName?: string };
}

export interface ChatOverviewItem {
  id: string;
  name?: string | null;
  picture?: string | null;
  lastMessage?: ChatMessageItem | null;
}

export interface ApiKeyItem {
  id: string;
  key: string;
  isActive: boolean;
  isAdmin: boolean;
  session: string | null;
}

export function obterChave(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function guardarChave(chave: string) {
  localStorage.setItem(STORAGE_KEY, chave.trim());
}

export function limparChave() {
  localStorage.removeItem(STORAGE_KEY);
}

async function pedir<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const chave = obterChave();
  const headers = new Headers(init.headers || {});
  if (chave) headers.set('X-Api-Key', chave);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const resp = await fetch(caminho, { ...init, headers });
  if (resp.status === 401) {
    throw new Error('401: Chave de API inválida ou ausente.');
  }
  const text = await resp.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!resp.ok) {
    const msg =
      (data as { message?: string; error?: string })?.message ||
      (data as { error?: string })?.error ||
      `Erro HTTP ${resp.status}`;
    throw new Error(Array.isArray(msg) ? msg.join(', ') : String(msg));
  }
  return data as T;
}

export async function pedirBlobUrl(caminho: string, accept = 'image/png'): Promise<string> {
  const chave = obterChave();
  const headers: Record<string, string> = { Accept: accept };
  if (chave) headers['X-Api-Key'] = chave;
  const resp = await fetch(caminho, { headers });
  if (!resp.ok) {
    const errTxt = await resp.text().catch(() => '');
    throw new Error(errTxt || `Erro HTTP ${resp.status}`);
  }
  const blob = await resp.blob();
  return URL.createObjectURL(blob);
}

export const waha = {
  ping: () => pedir<{ message: string }>('/ping'),
  health: () => pedir<{ status: string }>('/health'),
  version: () => pedir<VersionInfo>('/api/server/version'),
  serverStatus: () => pedir<ServerStatus>('/api/server/status'),
  restartServer: () => pedir<{ stopping: boolean }>('/api/server/stop', { method: 'POST', body: JSON.stringify({ force: false }) }),

  listSessions: (all = true) => pedir<SessionInfo[]>(`/api/sessions?all=${all ? 'true' : 'false'}`),
  createSession: (body: { name: string; start?: boolean; config?: SessionConfig }) =>
    pedir<SessionInfo>('/api/sessions', { method: 'POST', body: JSON.stringify(body) }),
  updateSession: (name: string, config: SessionConfig) =>
    pedir<SessionInfo>(`/api/sessions/${encodeURIComponent(name)}`, {
      method: 'PUT',
      body: JSON.stringify({ config }),
    }),
  startSession: (name: string) =>
    pedir<SessionInfo>(`/api/sessions/${encodeURIComponent(name)}/start`, { method: 'POST' }),
  stopSession: (name: string) =>
    pedir<SessionInfo>(`/api/sessions/${encodeURIComponent(name)}/stop`, { method: 'POST' }),
  restartSession: (name: string) =>
    pedir<SessionInfo>(`/api/sessions/${encodeURIComponent(name)}/restart`, { method: 'POST' }),
  logoutSession: (name: string) =>
    pedir<SessionInfo>(`/api/sessions/${encodeURIComponent(name)}/logout`, { method: 'POST' }),
  deleteSession: (name: string) =>
    pedir<void>(`/api/sessions/${encodeURIComponent(name)}`, { method: 'DELETE' }),

  requestPairingCode: (session: string, phoneNumber: string) =>
    pedir<{ code: string }>(`/api/${encodeURIComponent(session)}/auth/request-code`, {
      method: 'POST',
      body: JSON.stringify({ phoneNumber }),
    }),

  getChatsOverview: (session: string, limit = 40) =>
    pedir<ChatOverviewItem[]>(`/api/${encodeURIComponent(session)}/chats/overview?limit=${limit}`),
  getChatMessages: (session: string, chatId: string, limit = 50) =>
    pedir<ChatMessageItem[]>(
      `/api/${encodeURIComponent(session)}/chats/${encodeURIComponent(chatId)}/messages?limit=${limit}&downloadMedia=false`
    ),
  readChatMessages: (session: string, chatId: string) =>
    pedir<unknown>(`/api/${encodeURIComponent(session)}/chats/${encodeURIComponent(chatId)}/messages/read`, {
      method: 'POST',
    }),

  checkNumberStatus: (session: string, phone: string) =>
    pedir<{ numberExists: boolean; chatId?: string }>(
      `/api/checkNumberStatus?phone=${encodeURIComponent(phone)}&session=${encodeURIComponent(session)}`
    ),
  sendText: (body: { session: string; chatId: string; text: string }) =>
    pedir<Record<string, unknown>>('/api/sendText', { method: 'POST', body: JSON.stringify(body) }),
  sendImage: (body: { session: string; chatId: string; file: { url: string }; caption?: string }) =>
    pedir<Record<string, unknown>>('/api/sendImage', { method: 'POST', body: JSON.stringify(body) }),

  listKeys: () => pedir<ApiKeyItem[]>('/api/keys'),
  createKey: (body: { isAdmin: boolean; session: string | null; isActive: boolean }) =>
    pedir<ApiKeyItem>('/api/keys', { method: 'POST', body: JSON.stringify(body) }),
  deleteKey: (id: string) => pedir<{ result: true }>(`/api/keys/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export function formatarChatId(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  if (s.includes('@')) return s;
  const digits = s.replace(/\D/g, '');
  return digits ? `${digits}@c.us` : s;
}

export function formatarTelefoneLimpo(jid?: string | null): string {
  if (!jid) return '';
  const num = jid.split('@')[0];
  return num ? `+${num}` : jid;
}
