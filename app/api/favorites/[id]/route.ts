import { getAuthenticatedUser, unauthorized } from '@/app/auth';
import { getDatabase } from '@/db';

export const runtime = 'edge';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { id } = await context.params;
  const database = getDatabase();
  const accessible = await database.prepare(
    "SELECT id FROM prompt_pairs WHERE id = ? AND (owner_id = ? OR visibility = 'public') LIMIT 1"
  ).bind(id, user.id).first();
  if (!accessible) return json({ error: '内容不存在或当前不可见' }, 404);

  await database.prepare(
    'INSERT OR IGNORE INTO prompt_favorites (user_id, pair_id, created_at) VALUES (?, ?, ?)'
  ).bind(user.id, id, Date.now()).run();
  return json({ favorite: true, id });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { id } = await context.params;
  await getDatabase().prepare(
    'DELETE FROM prompt_favorites WHERE user_id = ? AND pair_id = ?'
  ).bind(user.id, id).run();
  return json({ favorite: false, id });
}
