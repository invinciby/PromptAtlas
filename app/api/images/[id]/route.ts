import { getDatabase, getFiles } from '@/db';

export const runtime = 'edge';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const row = await getDatabase().prepare('SELECT image_key, image_type FROM prompt_pairs WHERE id = ? LIMIT 1').bind(id).first<{ image_key: string; image_type: string }>();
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
