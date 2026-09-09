import { getDatabase, getFiles } from '@/db';
import { getAuthenticatedUser, unauthorized } from '@/app/auth';

export const runtime = 'edge';

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { id } = await context.params;
  try {
    const row = await getDatabase().prepare(
      'SELECT image_key FROM generation_favorites WHERE id = ? AND owner_id = ? LIMIT 1'
    ).bind(id, user.id).first<{ image_key: string }>();
    if (!row) return Response.json({ error: '未找到该收藏' }, { status: 404 });
    await getFiles().delete(row.image_key);
    await getDatabase().prepare('DELETE FROM generation_favorites WHERE id = ? AND owner_id = ?').bind(id, user.id).run();
    return Response.json({ ok: true });
  } catch (error) {
    console.error('delete generation favorite failed', error);
    return Response.json({ error: '取消收藏失败，请稍后重试' }, { status: 500 });
  }
}
