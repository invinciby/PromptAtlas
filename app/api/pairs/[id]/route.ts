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
  const body = await request.json().catch(() => null) as { visibility?: unknown } | null;
  const visibility = body?.visibility;
  if (visibility !== 'private' && visibility !== 'public') {
    return json({ error: '可见范围不正确' }, 400);
  }

  const result = await getDatabase().prepare(
    'UPDATE prompt_pairs SET visibility = ? WHERE id = ? AND owner_id = ?'
  ).bind(visibility, id, user.id).run();

  if (!result.meta.changes) return json({ error: '内容不存在或无权修改' }, 404);
  return json({ updated: true, id, visibility });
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
