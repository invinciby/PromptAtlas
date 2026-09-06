import { getAuthenticatedUser, unauthorized } from '@/app/auth';

export const runtime = 'edge';

const allowedPaths = new Set(['/models', '/chat/completions', '/images/generations']);

function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host === '::1' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (/^(127|10|0)\./.test(host) || /^169\.254\./.test(host) || /^192\.168\./.test(host)) return true;
  const match = host.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

export async function POST(request: Request) {
  if (!getAuthenticatedUser(request)) return unauthorized();

  let input: { baseUrl?: string; apiKey?: string; path?: string; method?: string; body?: unknown };
  try { input = await request.json(); }
  catch { return Response.json({ error: { message: '请求格式不正确' } }, { status: 400 }); }

  if (!input.baseUrl || !input.apiKey || !input.path || !allowedPaths.has(input.path)) {
    return Response.json({ error: { message: '模型连接配置不完整' } }, { status: 400 });
  }

  let target: URL;
  try {
    const base = new URL(input.baseUrl);
    if (base.protocol !== 'https:' || isPrivateHost(base.hostname) || base.username || base.password) throw new Error('unsafe');
    const endpointSuffixes = ['/chat/completions', '/images/generations', '/models'];
    let pathname = base.pathname.replace(/\/+$/, '');
    const suffix = endpointSuffixes.find((item) => pathname.endsWith(item));
    if (suffix) pathname = pathname.slice(0, -suffix.length);
    base.pathname = pathname || '/';
    base.search = '';
    base.hash = '';
    target = new URL(`${base.href.replace(/\/+$/, '')}/${input.path.replace(/^\/+/, '')}`);
    if (target.origin !== base.origin) throw new Error('unsafe');
  } catch {
    return Response.json({ error: { message: 'Base URL 必须是安全的公网 HTTPS 地址' } }, { status: 400 });
  }

  const method = input.method === 'GET' ? 'GET' : 'POST';
  try {
    const upstream = await fetch(target, {
      method,
      redirect: 'manual',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${input.apiKey}` },
      body: method === 'POST' ? JSON.stringify(input.body ?? {}) : undefined,
      signal: AbortSignal.timeout(120_000)
    });
    if (upstream.status >= 300 && upstream.status < 400) {
      return Response.json(
        { error: { message: '中转站返回了重定向，请直接填写最终的 HTTPS API 地址' } },
        { status: 502, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const headers = new Headers({ 'Content-Type': upstream.headers.get('Content-Type') || 'application/json', 'Cache-Control': 'no-store' });
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    console.error('model proxy request failed', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: { message: '无法连接模型服务，请检查 Base URL 或中转站状态' } }, { status: 502 });
  }
}
