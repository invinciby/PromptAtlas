import { getDatabase, getFiles } from '@/db';
import { getAuthenticatedUser, unauthorized } from '@/app/auth';

export const runtime = 'edge';

const allowedCategories = new Set(['科研论文绘图', '实验结果绘图', '项目答辩 / 基金', '知识学习故事图']);
const allowedTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  try {
    // This site was private before account ownership was introduced, so its
    // existing rows belong to the first (owner) account that opens the update.
    await getDatabase().prepare("UPDATE prompt_pairs SET owner_id = ? WHERE owner_id = ''").bind(user.id).run();
    const url = new URL(request.url);
    const query = (url.searchParams.get('q') || '').trim().slice(0, 120);
    const category = (url.searchParams.get('category') || '').trim();
    const scope = url.searchParams.get('scope') || 'all';
    const page = Math.max(1, Math.min(10_000, Number(url.searchParams.get('page')) || 1));
    const pageSize = Math.max(6, Math.min(48, Number(url.searchParams.get('pageSize')) || 18));
    const where = ["(pp.owner_id = ? OR pp.visibility = 'public')"];
    const values: unknown[] = [user.id];
    if (scope === 'mine') { where.push('pp.owner_id = ?'); values.push(user.id); }
    if (scope === 'shared') { where.push("pp.owner_id != ? AND pp.visibility = 'public'"); values.push(user.id); }
    if (allowedCategories.has(category)) { where.push('pp.category = ?'); values.push(category); }
    if (query) {
      const escaped = query.replace(/[\\%_]/g, '\\$&');
      where.push("(pp.title LIKE ? ESCAPE '\\' OR pp.prompt LIKE ? ESCAPE '\\' OR pp.frame LIKE ? ESCAPE '\\' OR pp.source LIKE ? ESCAPE '\\' OR COALESCE(pp.model, '') LIKE ? ESCAPE '\\')");
      const pattern = `%${escaped}%`;
      values.push(pattern, pattern, pattern, pattern, pattern);
    }
    const database = getDatabase();
    const count = await database.prepare(`SELECT COUNT(*) AS total FROM prompt_pairs pp WHERE ${where.join(' AND ')}`).bind(...values).first<{ total: number }>();
    const total = Number(count?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const result = await database.prepare(`
      SELECT pp.id, pp.owner_id, pp.title, pp.prompt, pp.category, pp.content_type, pp.source, pp.model, pp.visibility, pp.frame,
        pp.colors, pp.image_name, pp.image_type, pp.image_size, pp.created_at, pp.updated_at,
        CASE WHEN pf.pair_id IS NULL THEN 0 ELSE 1 END AS is_favorite
      FROM prompt_pairs pp
      LEFT JOIN prompt_favorites pf ON pf.pair_id = pp.id AND pf.user_id = ?
      WHERE ${where.join(' AND ')}
      ORDER BY pp.created_at DESC, pp.id DESC LIMIT ? OFFSET ?
    `).bind(user.id, ...values, pageSize, (safePage - 1) * pageSize).all();
    const summary = await database.prepare(`
      SELECT COUNT(*) AS total,
        SUM(CASE WHEN content_type = 'prompt_pair' THEN 1 ELSE 0 END) AS prompts,
        SUM(CASE WHEN content_type = 'reference' THEN 1 ELSE 0 END) AS references
      FROM prompt_pairs WHERE owner_id = ?
    `).bind(user.id).first<Record<string, unknown>>();
    const favoriteSummary = await database.prepare('SELECT COUNT(*) AS total FROM prompt_favorites WHERE user_id = ?').bind(user.id).first<{ total: number }>();
    return json({ items: result.results.map((row: Record<string, unknown>) => ({
      id: row.id,
      title: row.title,
      prompt: row.prompt,
      category: row.category,
      contentType: row.content_type,
      source: row.source,
      model: row.model,
      visibility: row.visibility,
      ownedByCurrentUser: row.owner_id === user.id,
      favorite: row.is_favorite === 1,
      frame: row.frame,
      colors: JSON.parse(String(row.colors || '[]')),
      imageName: row.image_name,
      imageType: row.image_type,
      imageSize: row.image_size,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      imageUrl: `/api/images/${row.id}`
    })), pagination: { page: safePage, pageSize, total, totalPages }, summary: { total: Number(summary?.total || 0), prompts: Number(summary?.prompts || 0), references: Number(summary?.references || 0), favorites: Number(favoriteSummary?.total || 0) } });
  } catch (error) {
    console.error('list pairs failed', error);
    return json({ error: '暂时无法读取内容库' }, 500);
  }
}

export async function POST(request: Request) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  let uploadedKey = '';
  try {
    const form = await request.formData();
    const image = form.get('image');
    const title = String(form.get('title') || '').trim();
    const prompt = String(form.get('prompt') || '').trim();
    const category = String(form.get('category') || '').trim();
    const contentType = String(form.get('contentType') || 'prompt_pair');
    const source = String(form.get('source') || '').trim();
    const model = String(form.get('model') || '').trim().slice(0, 120);
    const visibility = String(form.get('visibility') || 'private');
    const frame = String(form.get('frame') || '').trim();
    let colors: unknown;
    try { colors = JSON.parse(String(form.get('colors') || '[]')); } catch { colors = null; }

    if (!(image instanceof File) || !title || !frame || !allowedCategories.has(category) || !['prompt_pair', 'reference'].includes(contentType) || !['private', 'public'].includes(visibility)) {
      return json({ error: '图片、标题、分类和框架均为必填项' }, 400);
    }
    if (contentType === 'prompt_pair' && !prompt) return json({ error: 'Prompt—图片对需要填写生成 Prompt' }, 400);
    if (!allowedTypes.has(image.type) || image.size > 20 * 1024 * 1024) {
      return json({ error: '图片必须为不超过 20MB 的 PNG、JPG 或 WEBP' }, 400);
    }
    if (title.length > 160 || prompt.length > 5000 || source.length > 800 || !Array.isArray(colors) || colors.length > 12 || !colors.every(c => /^#[0-9a-f]{6}$/i.test(String(c)))) {
      return json({ error: '内容格式不正确' }, 400);
    }

    const id = crypto.randomUUID();
    const extension = image.type === 'image/png' ? 'png' : image.type === 'image/webp' ? 'webp' : 'jpg';
    uploadedKey = `prompt-pairs/${id}.${extension}`;
    await getFiles().put(uploadedKey, image.stream(), {
      httpMetadata: { contentType: image.type, cacheControl: 'private, max-age=3600' },
      customMetadata: { originalName: image.name.slice(0, 200) }
    });
    const createdAt = Date.now();
    await getDatabase().prepare(`
      INSERT INTO prompt_pairs
      (id, owner_id, title, prompt, category, content_type, source, model, visibility, frame, colors, image_key, image_name, image_type, image_size, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(id, user.id, title, prompt, category, contentType, source.slice(0, 800), model || null, visibility, frame.slice(0, 120), JSON.stringify(colors), uploadedKey, image.name.slice(0, 200), image.type, image.size, createdAt, createdAt).run();
    return json({ item: { id, title, prompt, category, contentType, source, model, visibility, ownedByCurrentUser: true, favorite: false, frame, colors, createdAt, updatedAt: createdAt, imageUrl: `/api/images/${id}` } }, 201);
  } catch (error) {
    if (uploadedKey) await getFiles().delete(uploadedKey).catch(() => undefined);
    console.error('create pair failed', error);
    return json({ error: '上传失败，请稍后重试' }, 500);
  }
}
