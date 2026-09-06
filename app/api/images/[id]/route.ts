import { getDatabase, getFiles } from '@/db';
import { getAuthenticatedUser, unauthorized } from '@/app/auth';

export const runtime = 'edge';

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const { id } = await context.params;
  const row = await getDatabase().prepare("SELECT image_key, image_type FROM prompt_pairs WHERE id = ? AND (owner_id = ? OR visibility = 'public') LIMIT 1").bind(id, user.id).first<{ image_key: string; image_type: string }>();
  if (!row) return new Response('Not found', { status: 404 });
  const object = await getFiles().get(row.image_key);
  if (!object) return new Response('Not found', { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('Content-Type', row.image_type);
  headers.set('Cache-Control', 'private, max-age=3600');
  headers.set('ETag', object.httpEtag);
  return new Response(object.body, { headers });
}
