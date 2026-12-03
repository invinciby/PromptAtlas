import { getAuthenticatedUser, unauthorized } from '@/app/auth';

export const runtime = 'edge';

type Provider = 'openai' | 'gemini' | 'anthropic' | 'compatible';
type ProxyInput = {
  baseUrl?: string;
  apiKey?: string;
  path?: string;
  method?: string;
  body?: Record<string, unknown>;
  provider?: string;
  textModel?: string;
  imageModel?: string;
};

const allowedPaths = new Set(['/models', '/chat/completions', '/images/generations', '/diagnostics']);

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host === '::1' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (/^(127|10|0)\./.test(host) || /^169\.254\./.test(host) || /^192\.168\./.test(host)) return true;
  const match = host.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

function providerOf(value: string | undefined): Provider {
  return value === 'gemini' || value === 'anthropic' || value === 'compatible' ? value : 'openai';
}

function safeBaseUrl(value: string) {
  const base = new URL(value);
  if (base.protocol !== 'https:' || isPrivateHost(base.hostname) || base.username || base.password) throw new Error('unsafe');
  base.search = '';
  base.hash = '';
  return base;
}

function endpoint(base: URL, provider: Provider, path: string) {
  const normalized = new URL(base);
  const knownSuffixes = ['/chat/completions', '/images/generations', '/models', '/messages'];
  let pathname = normalized.pathname.replace(/\/+$/, '');
  const suffix = knownSuffixes.find(item => pathname.endsWith(item));
  if (suffix) pathname = pathname.slice(0, -suffix.length);
  if (provider === 'anthropic' && !pathname.endsWith('/v1')) pathname = `${pathname}/v1`;
  normalized.pathname = pathname || '/';
  const translatedPath = provider === 'anthropic' && path === '/chat/completions' ? '/messages' : path;
  const target = new URL(`${normalized.href.replace(/\/+$/, '')}/${translatedPath.replace(/^\/+/, '')}`);
  if (target.origin !== normalized.origin) throw new Error('unsafe');
  return target;
}

function headersFor(provider: Provider, apiKey: string) {
  const headers = new Headers({ 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` });
  if (provider === 'anthropic') headers.set('anthropic-version', '2023-06-01');
  return headers;
}

function anthropicBody(body: Record<string, unknown>) {
  const rawMessages = Array.isArray(body.messages) ? body.messages as Array<Record<string, unknown>> : [];
  const system = rawMessages.filter(message => message.role === 'system').map(message => String(message.content || '')).filter(Boolean).join('\n\n');
  const messages = rawMessages.filter(message => message.role !== 'system').map(message => ({
    role: message.role === 'assistant' ? 'assistant' : 'user',
    content: typeof message.content === 'string' ? message.content : JSON.stringify(message.content ?? '')
  }));
  return { model: body.model, max_tokens: Number(body.max_tokens) || 4096, system: system || undefined, messages };
}

async function upstreamError(upstream: Response, target?: URL) {
  const payload = await upstream.json().catch(() => null) as Record<string, unknown> | null;
  const nested = payload?.error as Record<string, unknown> | undefined;
  return Response.json({
    error: {
      message: String(nested?.message || payload?.message || `模型服务返回 ${upstream.status}`),
      providerStatus: upstream.status,
      upstream: target ? `${target.origin}${target.pathname}` : undefined
    }
  }, { status: upstream.status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  if (!getAuthenticatedUser(request)) return unauthorized();

  let input: ProxyInput;
  try { input = await request.json(); }
  catch { return Response.json({ error: { message: '请求格式不正确' } }, { status: 400 }); }
  if (!input.baseUrl || !input.apiKey || !input.path || !allowedPaths.has(input.path)) {
    return Response.json({ error: { message: '模型连接配置不完整' } }, { status: 400 });
  }

  const provider = providerOf(input.provider);
  if (provider === 'anthropic' && input.path === '/images/generations') {
    return Response.json({ error: { message: 'Claude 当前只用于 Prompt 优化，不提供图片生成接口' } }, { status: 400 });
  }

  let base: URL;
  try { base = safeBaseUrl(input.baseUrl); }
  catch { return Response.json({ error: { message: 'Base URL 必须是安全的公网 HTTPS 地址' } }, { status: 400 }); }

  try {
    if (input.path === '/diagnostics') {
      const modelsTarget = endpoint(base, provider, '/models');
      const startedAt = Date.now();
      const upstream = await fetch(modelsTarget, { method: 'GET', redirect: 'manual', headers: headersFor(provider, input.apiKey), signal: AbortSignal.timeout(20_000) });
      const latencyMs = Date.now() - startedAt;
      if (!upstream.ok) return upstreamError(upstream, modelsTarget);
      const payload = await upstream.json().catch(() => ({})) as Record<string, unknown>;
      const rows = Array.isArray(payload.data) ? payload.data as Array<Record<string, unknown>> : [];
      const modelIds = rows.map(row => String(row.id || '')).filter(Boolean);
      const textModel = String(input.textModel || '');
      const imageModel = String(input.imageModel || '');
      return Response.json({
        ok: true,
        provider,
        latencyMs,
        modelCount: modelIds.length,
        text: { supported: true, configured: Boolean(textModel), modelFound: !modelIds.length || modelIds.includes(textModel) },
        image: { supported: provider !== 'anthropic', configured: Boolean(imageModel), modelFound: !imageModel || !modelIds.length || modelIds.includes(imageModel) },
        note: provider === 'anthropic' ? 'Claude 可用于 Prompt 优化；图片生成请另选 OpenAI、Gemini 或兼容服务。' : '已完成接口、鉴权与模型列表检查。'
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const target = endpoint(base, provider, input.path);
    const method = input.method === 'GET' ? 'GET' : 'POST';
    const body = provider === 'anthropic' && input.path === '/chat/completions'
      ? anthropicBody(input.body || {})
      : (input.body || {});
    const upstream = await fetch(target, {
      method,
      redirect: 'manual',
      headers: headersFor(provider, input.apiKey),
      body: method === 'POST' ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(120_000)
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      return Response.json({ error: { message: '模型服务返回了重定向，请直接填写最终的 HTTPS API 地址' } }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
    if (!upstream.ok) return upstreamError(upstream, target);

    if (provider === 'anthropic' && input.path === '/chat/completions') {
      const payload = await upstream.json() as Record<string, unknown>;
      const blocks = Array.isArray(payload.content) ? payload.content as Array<Record<string, unknown>> : [];
      const content = blocks.filter(block => block.type === 'text').map(block => String(block.text || '')).join('\n');
      return Response.json({
        id: payload.id,
        model: payload.model,
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: payload.stop_reason || 'stop' }],
        usage: payload.usage
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const headers = new Headers({ 'Content-Type': upstream.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store' });
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    const name = error instanceof Error ? error.name : 'unknown';
    const cause = error instanceof Error && error.cause instanceof Error ? error.cause.message : '';
    const reason = error instanceof Error ? error.message : 'unknown';
    console.error('model proxy request failed', name, reason, cause);
    const timeout = name === 'TimeoutError' || name === 'AbortError';
    const message = timeout
      ? '模型服务响应超时（超过 120 秒），可能是单次生成内容过长或中转站过慢'
      : '无法连接模型服务，请检查 Base URL、模型供应商或中转站状态';
    const upstreamUrl = (() => { try { const t = endpoint(base, provider, input.path); return t.origin + t.pathname; } catch { return undefined; } })();
    return Response.json({ error: { message, kind: timeout ? 'timeout' : 'network', detail: [name, cause || reason].filter(Boolean).join(' · '), upstream: upstreamUrl } }, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
