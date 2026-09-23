import { getAuthenticatedUser, unauthorized } from '@/app/auth';
import { getDatabase } from '@/db';

export const runtime = 'edge';

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { id } = await context.params;
  const database = getDatabase();
  const result = await database.batch([
    database.prepare('UPDATE generation_favorites SET prompt_version_id = NULL WHERE prompt_version_id = ? AND owner_id = ?').bind(id, user.id),
    database.prepare('UPDATE prompt_versions SET parent_version_id = NULL WHERE parent_version_id = ? AND owner_id = ?').bind(id, user.id),
    database.prepare('DELETE FROM prompt_versions WHERE id = ? AND owner_id = ?').bind(id, user.id)
  ]);
  if (!result[2]?.meta.changes) return Response.json({ error: '版本不存在或无权删除' }, { status: 404 });
  return Response.json({ deleted: true, id });
}
