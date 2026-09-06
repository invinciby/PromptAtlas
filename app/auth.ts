export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string;
};

function decodeDisplayName(value: string | null) {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function getAuthenticatedUser(request: Request): AuthenticatedUser | null {
  const id = request.headers.get('oai-authenticated-user-id')?.trim();
  if (!id) return null;

  const email = request.headers.get('oai-authenticated-user-email')?.trim() || '';
  const headerEncoding = request.headers.get('oai-authenticated-user-full-name-encoding');
  const rawName = request.headers.get('oai-authenticated-user-full-name');
  const decodedName = headerEncoding === 'percent-encoded-utf-8'
    ? decodeDisplayName(rawName)
    : (rawName || '').trim();

  return {
    id,
    email,
    name: decodedName || email.split('@')[0] || 'PromptAtlas 用户'
  };
}

export function unauthorized() {
  return Response.json(
    { error: '请先使用 ChatGPT 账号登录' },
    { status: 401, headers: { 'Cache-Control': 'no-store' } }
  );
}
