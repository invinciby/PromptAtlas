import { getDatabase, getFiles } from '@/db';
import { getAuthenticatedUser, unauthorized } from '@/app/auth';

export const runtime = 'edge';

const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  try {
    const result = await getDatabase().prepare(`
      SELECT id, title, prompt, model, provider, size, quality, image_type, image_size, created_at
      FROM generation_favorites
      WHERE owner_id = ?
      ORDER BY created_at DESC
      LIMIT 100
    `).bind(user.id).all();
    return json({ items: result.results.map((row: Record<string, unknown>) => ({
      id: row.id,
      title: row.title,
      prompt: row.prompt,
      model: row.model,
      provider: row.provider,
      size: row.size,
      quality: row.quality,
      imageType: row.image_type,
      imageSize: row.image_size,
      createdAt: row.created_at,
      imageUrl: `/api/generations/${row.id}/image`
    })) });
  } catch (error) {
    console.error('list generation favorites failed', error);
    return json({ error: '暂时无法读取生图收藏' }, 500);
  }
}

export async function POST(request: Request) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  let imageKey = '';
  try {
    const form = await request.formData();
    const image = form.get('image');
    const title = String(form.get('title') || '生成方案').trim().slice(0, 100);
    const prompt = String(form.get('prompt') || '').trim();
    const model = String(form.get('model') || '').trim().slice(0, 120);
    const provider = String(form.get('provider') || '').trim().slice(0, 120);
    const size = String(form.get('size') || '').trim().slice(0, 40);
    const quality = String(form.get('quality') || '').trim().slice(0, 40);

    if (!(image instanceof File) || !prompt || !model || !size || !quality) {
      return json({ error: '图片、Prompt、模型和生成参数均需要保存' }, 400);
    }
    if (!allowedTypes.has(image.type) || image.size > 20 * 1024 * 1024 || prompt.length > 12000) {
      return json({ error: '收藏内容格式不正确，图片需小于 20MB' }, 400);
    }

    const id = crypto.randomUUID();
    const extension = image.type === 'image/png' ? 'png' : image.type === 'image/webp' ? 'webp' : 'jpg';
    imageKey = `generation-favorites/${id}.${extension}`;
    await getFiles().put(imageKey, image.stream(), {
      httpMetadata: { contentType: image.type, cacheControl: 'private, max-age=3600' }
    });
    const createdAt = Date.now();
    await getDatabase().prepare(`
      INSERT INTO generation_favorites
      (id, owner_id, title, prompt, model, provider, size, quality, image_key, image_type, image_size, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(id, user.id, title || '生成方案', prompt, model, provider, size, quality, imageKey, image.type, image.size, createdAt).run();
    return json({ item: { id, title: title || '生成方案', prompt, model, provider, size, quality, imageType: image.type, imageSize: image.size, createdAt, imageUrl: `/api/generations/${id}/image` } }, 201);
  } catch (error) {
    if (imageKey) await getFiles().delete(imageKey).catch(() => undefined);
    console.error('save generation favorite failed', error);
    return json({ error: '收藏生成结果失败，请稍后重试' }, 500);
  }
}
