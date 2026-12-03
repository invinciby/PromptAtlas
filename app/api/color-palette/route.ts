import { getAuthenticatedUser, unauthorized } from '@/app/auth';

export const runtime = 'edge';

const UPSTREAM = 'https://mycolor.space/';
const GRADIENT_NAMES = new Set(['Generic Gradient', 'Matching Gradient', 'Skip Gradient', 'Skip Shade Gradient']);
const SHADE_NAMES = new Set(['Shades', 'Random Shades']);

type Palette = { id: string; name: string; type: 'gradient' | 'shades' | 'palette'; colors: string[] };

function normalizeHex(value: string | null) {
  const raw = (value || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw)) return raw.split('').map(ch => ch + ch).join('').toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(raw)) return raw.toUpperCase();
  return null;
}

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function parsePalettes(html: string): Palette[] {
  const palettes: Palette[] = [];
  const blockRe = /<div class=["']color-palette(?:\s[^"']*)?["'][^>]*>\s*<h2>([^<]+)<\/h2>([\s\S]*?)(?=<div class=["']color-palette(?:\s[^"']*)?["']|<footer|$)/g;
  let block: RegExpExecArray | null;
  while ((block = blockRe.exec(html))) {
    const name = block[1].trim();
    const colors: string[] = [];
    const colorRe = /class=["']color["'][^>]*style=["'][^"']*?background:\s*(#[0-9a-fA-F]{6})/g;
    let color: RegExpExecArray | null;
    while ((color = colorRe.exec(block[2]))) colors.push(color[1].toUpperCase());
    if (!colors.length) continue;
    const type = GRADIENT_NAMES.has(name) ? 'gradient' : SHADE_NAMES.has(name) ? 'shades' : 'palette';
    palettes.push({ id: slug(name), name, type, colors });
  }
  return palettes;
}

export async function GET(request: Request) {
  if (!getAuthenticatedUser(request)) return unauthorized();

  const hex = normalizeHex(new URL(request.url).searchParams.get('hex'));
  if (!hex) return Response.json({ error: { message: '请输入有效的 HEX 颜色，例如 AD0200 或 #AD0200' } }, { status: 400 });

  try {
    const target = new URL(UPSTREAM);
    target.searchParams.set('hex', `#${hex}`);
    target.searchParams.set('sub', '1');
    const upstream = await fetch(target, {
      redirect: 'manual',
      headers: { Accept: 'text/html', 'User-Agent': 'PromptAtlas/1.0 (color palette helper)' },
      signal: AbortSignal.timeout(15_000)
    });
    if (!upstream.ok) return Response.json({ error: { message: `配色服务返回 ${upstream.status}` } }, { status: 502 });

    const palettes = parsePalettes(await upstream.text());
    if (!palettes.length) return Response.json({ error: { message: '未能解析配色结果，原站页面结构可能已变化' } }, { status: 502 });

    return Response.json(
      { hex: `#${hex}`, source: { name: 'ColorSpace', url: `${UPSTREAM}?hex=%23${hex}&sub=1` }, count: palettes.length, palettes },
      { headers: { 'Cache-Control': 'private, max-age=86400' } }
    );
  } catch (error) {
    console.error('color palette request failed', error instanceof Error ? error.message : 'unknown');
    return Response.json({ error: { message: '无法连接配色服务，请稍后重试' } }, { status: 502 });
  }
}
