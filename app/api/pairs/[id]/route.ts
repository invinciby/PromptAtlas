import { getAuthenticatedUser, unauthorized } from '@/app/auth';
import { getDatabase, getFiles } from '@/db';

export const runtime = 'edge';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const { id } = await context.params;
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return json({ error: '请求格式不正确' }, 400);
  const database = getDatabase();
  const current = await database.prepare(`
    SELECT title, prompt, category, content_type, source, model, visibility, frame, colors
    FROM prompt_pairs WHERE id = ? AND owner_id = ? LIMIT 1
  `).bind(id, user.id).first<Record<string, unknown>>();
  if (!current) return json({ error: '内容不存在或无权修改' }, 404);

  const title = String(body.title ?? current.title).trim();
  const prompt = String(body.prompt ?? current.prompt).trim();
  const category = String(body.category ?? current.category).trim();
  const contentType = String(body.contentType ?? current.content_type);
  const source = String(body.source ?? current.source).trim();
  const model = String(body.model ?? current.model ?? '').trim();
  const visibility = String(body.visibility ?? current.visibility);
  const frame = String(body.frame ?? current.frame).trim();
  let colors: unknown = body.colors;
  if (colors === undefined) {
    try { colors = JSON.parse(String(current.colors || '[]')); } catch { colors = null; }
  }
  const allowedCategories = new Set(['科研论文绘图', '实验结果绘图', '项目答辩 / 基金', '知识学习故事图']);
  if (!title || title.length > 160 || !frame || frame.length > 120 || !allowedCategories.has(category) || !['prompt_pair', 'reference'].includes(contentType) || !['private', 'public'].includes(visibility)) {
    return json({ error: '标题、分类、框架或可见范围不正确' }, 400);
  }
  if (contentType === 'prompt_pair' && !prompt) return json({ error: 'Prompt—图片对需要填写生成 Prompt' }, 400);
  if (prompt.length > 5000 || source.length > 800 || model.length > 120 || !Array.isArray(colors) || colors.length > 12 || !colors.every(c => /^#[0-9a-f]{6}$/i.test(String(c)))) {
    return json({ error: '内容格式不正确' }, 400);
  }

  const updatedAt = Date.now();
  const result = await database.prepare(`
    UPDATE prompt_pairs SET title = ?, prompt = ?, category = ?, content_type = ?, source = ?, model = ?, visibility = ?, frame = ?, colors = ?, updated_at = ?
    WHERE id = ? AND owner_id = ?
  `).bind(title, prompt, category, contentType, source, model || null, visibility, frame, JSON.stringify(colors), updatedAt, id, user.id).run();

  if (!result.meta.changes) return json({ error: '内容不存在或无权修改' }, 404);
  return json({ updated: true, item: { id, title, prompt, category, contentType, source, model, visibility, frame, colors, updatedAt } });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();

  const { id } = await context.params;
  const database = getDatabase();
  const row = await database.prepare(
    'SELECT image_key FROM prompt_pairs WHERE id = ? AND owner_id = ? LIMIT 1'
  ).bind(id, user.id).first<{ image_key: string }>();

  if (!row) return json({ error: '内容不存在或已被删除' }, 404);

  await database.batch([
    database.prepare('DELETE FROM prompt_favorites WHERE pair_id = ?').bind(id),
    database.prepare('DELETE FROM prompt_pairs WHERE id = ? AND owner_id = ?').bind(id, user.id)
  ]);

  try {
    await getFiles().delete(row.image_key);
  } catch (error) {
    // Metadata is already gone, so the user's delete has succeeded. Keep a log
    // for later object-store cleanup instead of surfacing a misleading failure.
    console.error('delete orphaned image failed', error);
  }

  return json({ deleted: true, id });
}
