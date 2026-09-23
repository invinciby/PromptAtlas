import { getAuthenticatedUser, unauthorized } from '@/app/auth';
import { getDatabase } from '@/db';

export const runtime = 'edge';

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function parseTerms(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(item => String(item).trim().slice(0, 200)).filter(Boolean))].slice(0, 30);
}

export async function GET(request: Request) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const url = new URL(request.url);
  const page = Math.max(1, Math.min(1_000, Number(url.searchParams.get('page')) || 1));
  const pageSize = Math.max(5, Math.min(50, Number(url.searchParams.get('pageSize')) || 20));
  const database = getDatabase();
  try {
    const count = await database.prepare('SELECT COUNT(*) AS total FROM prompt_versions WHERE owner_id = ?').bind(user.id).first<{ total: number }>();
    const total = Number(count?.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const result = await database.prepare(`
      SELECT id, thread_id, version_number, parent_version_id, title, input_prompt, output_prompt,
        optimization_mode, optimizer_model, target_model, output_language, locked_terms, created_at
      FROM prompt_versions WHERE owner_id = ?
      ORDER BY created_at DESC LIMIT ? OFFSET ?
    `).bind(user.id, pageSize, (safePage - 1) * pageSize).all();
    return json({
      items: result.results.map((row: Record<string, unknown>) => ({
        id: row.id,
        threadId: row.thread_id,
        versionNumber: row.version_number,
        parentVersionId: row.parent_version_id,
        title: row.title,
        input: row.input_prompt,
        output: row.output_prompt,
        mode: row.optimization_mode,
        optimizerModel: row.optimizer_model,
        targetModel: row.target_model,
        outputLanguage: row.output_language,
        lockedTerms: JSON.parse(String(row.locked_terms || '[]')),
        createdAt: row.created_at
      })),
      pagination: { page: safePage, pageSize, total, totalPages }
    });
  } catch (error) {
    console.error('list prompt versions failed', error);
    return json({ error: '暂时无法读取 Prompt 版本' }, 500);
  }
}

export async function POST(request: Request) {
  const user = getAuthenticatedUser(request);
  if (!user) return unauthorized();
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return json({ error: '请求格式不正确' }, 400);

  const input = String(body.input || '').trim();
  const output = String(body.output || '').trim();
  const title = String(body.title || input.slice(0, 80) || '未命名 Prompt').trim().slice(0, 120);
  const mode = String(body.mode || '').trim().slice(0, 60);
  const optimizerModel = String(body.optimizerModel || '').trim().slice(0, 120);
  const targetModel = String(body.targetModel || '').trim().slice(0, 120);
  const outputLanguage = String(body.outputLanguage || '').trim().slice(0, 30);
  const lockedTerms = parseTerms(body.lockedTerms);
  const parentVersionId = String(body.parentVersionId || '').trim() || null;
  if (!input || !output || input.length > 12_000 || output.length > 20_000) {
    return json({ error: '原始 Prompt 和优化结果均为必填项' }, 400);
  }

  const database = getDatabase();
  try {
    const id = crypto.randomUUID();
    let threadId = id;
    let versionNumber = 1;
    if (parentVersionId) {
      const parent = await database.prepare(
        'SELECT thread_id FROM prompt_versions WHERE id = ? AND owner_id = ? LIMIT 1'
      ).bind(parentVersionId, user.id).first<{ thread_id: string }>();
      if (!parent) return json({ error: '父版本不存在或无权访问' }, 404);
      threadId = parent.thread_id;
      const latest = await database.prepare(
        'SELECT MAX(version_number) AS version_number FROM prompt_versions WHERE thread_id = ? AND owner_id = ?'
      ).bind(threadId, user.id).first<{ version_number: number }>();
      versionNumber = Number(latest?.version_number || 0) + 1;
    }
    const createdAt = Date.now();
    await database.prepare(`
      INSERT INTO prompt_versions
      (id, thread_id, owner_id, version_number, parent_version_id, title, input_prompt, output_prompt, optimization_mode, optimizer_model, target_model, output_language, locked_terms, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(id, threadId, user.id, versionNumber, parentVersionId, title, input, output, mode, optimizerModel, targetModel, outputLanguage, JSON.stringify(lockedTerms), createdAt).run();
    return json({ item: { id, threadId, versionNumber, parentVersionId, title, input, output, mode, optimizerModel, targetModel, outputLanguage, lockedTerms, createdAt } }, 201);
  } catch (error) {
    console.error('save prompt version failed', error);
    return json({ error: '保存 Prompt 版本失败，请稍后重试' }, 500);
  }
}
