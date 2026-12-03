/* ============================ 生成 HTML ============================ */

state.htmlSlides = [];
state.rawReplies = [];
state.slideChunkSize = 3;

/* ---------- 配图 ---------- */

// 用户在编排页给某页挂的图。图片本身是 dataURL，只留在本地，
// 送给模型的是「第几张、放在哪、说明是什么」，模型只输出占位结构，真实图片在渲染前注入。
// SLIDE_IMAGE_LIMIT 与 IMAGE_POSITIONS 定义在 js/01-core.js。

// 占位结构在所有风格里通用，渲染时由 wrapSlideHtml 注入这段样式兜底
const SLOT_CSS = `figure[data-slot]{margin:0;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center;min-width:0;min-height:0}
figure[data-slot] img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
figure[data-slot] figcaption{font-size:14px;line-height:1.45;color:#5A6676;text-align:center}`;

function slideImages(slide) {
  return Array.isArray(slide?.images) ? slide.images : [];
}

// dataURL → Uint8Array，写归档文件时用；不是 base64 dataURL 就返回 null
function dataUrlToBytes(src) {
  const match = /^data:image\/([a-z0-9+.-]+);base64,([\s\S]+)$/i.exec(String(src || ''));
  if (!match) return null;
  const ext = { jpeg: 'jpg', 'svg+xml': 'svg', 'x-icon': 'ico' }[match[1].toLowerCase()] || match[1].toLowerCase();
  try {
    const binary = atob(match[2].replace(/\s/g, ''));
    const data = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
    return { ext, data };
  } catch { return null; }
}

function imageSlotTemplate(id) {
  return `<figure data-slot="${id}"><img alt="一句话描述这张图" /><figcaption>图注</figcaption></figure>`;
}

// 拼进 prompt 的配图说明：只描述位置和用途，不带图片数据
function buildImagePromptBlock(slide) {
  const images = slideImages(slide);
  if (!images.length) return '';
  const lines = images.map(img => {
    const pos = IMAGE_POSITIONS[img.position] || IMAGE_POSITIONS.right;
    const cap = String(img.caption || '').trim();
    return `- ${img.id}｜位置：${pos.label}（${pos.hint}）｜说明：${cap || '用户未填，请依据本页内容自行写图注'}`;
  });
  return [
    '本页有用户指定配图，必须全部放进页面，一张都不能丢：',
    ...lines,
    '每张图用下面的占位结构放进正文（data-slot 的值原样保留），不要写 <img src>，程序会在渲染前填入真实图片：',
    imageSlotTemplate(images[0].id),
    '按上面指定的位置区域排布，不要把图堆在页尾；图注写这一张图在讲什么，不要写「示意图」这种空话。'
  ].join('\n');
}

const SLOT_PATTERN = /<figure[^>]*\bdata-slot=["']([^"']+)["'][^>]*>[\s\S]*?<\/figure>/gi;

function fillSlotMarkup(markup, img) {
  const src = String(img.src || '');
  const alt = esc(img.name || '配图');
  const caption = String(img.caption || '').trim();
  let out = markup;

  if (/<img\b/i.test(out)) {
    out = out.replace(/<img\b[^>]*>/i, tag => {
      let next = tag
        .replace(/\ssrc\s*=\s*("[^"]*"|'[^']*')/i, '')
        .replace(/\salt\s*=\s*("[^"]*"|'[^']*')/i, '');
      if (/\/>$/.test(next)) return next.replace(/\s*\/>$/, ` alt="${alt}" src="${src}" />`);
      return next.replace(/>$/, ` alt="${alt}" src="${src}">`);
    });
  } else {
    out = out.replace(/<\/figure>\s*$/i, `<img alt="${alt}" src="${src}" /></figure>`);
  }

  // 图注：用户填了就以用户的为准（输入框写的是「可留空，交给模型写」），
  // 用户留空才保留模型自己写的那句。
  if (caption) {
    if (/<figcaption[^>]*>[\s\S]*?<\/figcaption>/i.test(out)) {
      out = out.replace(/<figcaption([^>]*)>[\s\S]*?<\/figcaption>/i, `<figcaption$1>${esc(caption)}</figcaption>`);
    } else {
      out = out.replace(/<\/figure>\s*$/i, `<figcaption>${esc(caption)}</figcaption></figure>`);
    }
  }
  return out;
}

// 模型漏掉了某张图时，按用户指定位置补一块，避免图片静默丢失
function appendSlotMarkup(html, img) {
  const caption = String(img.caption || '').trim();
  const block = `<figure data-slot="${esc(img.id)}" style="width:100%;max-height:420px"><img alt="${esc(img.name || '配图')}" src="${esc(img.src || '')}" />${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}</figure>`;
  // 优先塞进主体结束前（academic-blue 的结论条之前），否则退回 section 末尾
  if (/<div class="concl"[\s\S]*$/i.test(html)) {
    return html.replace(/(<div class="concl"[^>]*>)/i, `${block}$1`);
  }
  return html.replace(/<\/section>\s*$/i, `${block}</section>`);
}

// 只认 slide.images 里真实存在的 slot，模型编造的 id 一律清掉
function injectSlideImages(html, slide) {
  const images = slideImages(slide);
  let out = String(html || '');
  if (!out) return out;

  const used = new Set();
  out = out.replace(SLOT_PATTERN, markup => {
    const id = /data-slot=["']([^"']+)["']/i.exec(markup)?.[1];
    const img = images.find(item => item.id === id);
    if (!img) return '';
    used.add(id);
    return fillSlotMarkup(markup, img);
  });

  for (const img of images) {
    if (!used.has(img.id)) out = appendSlotMarkup(out, img);
  }
  return out;
}

// 把用户输入、文档、以及用户改过的大纲一起整理成送给模型的内容
// subset 为本次要生成的那几页，offset 是它们在整本中的起始序号
function buildOutlineText(subset = state.slides, offset = 0, total = state.slides.length) {
  const lines = subset.map((slide, index) => {
    const no = offset + index + 1;
    const head = `${no}. ${slide.title || '未命名页面'}（${slide.kind || 'bullets'}）`;
    const body = slide.points?.length
      ? `\n   要点：${slide.points.join('；')}`
      : slide.lead ? `\n   说明：${slide.lead}` : slide.quote ? `\n   引用：${slide.quote}` : '';
    return head + body;
  });

  // 已经生成过的前几页用了哪些组件，传给模型避免整本版式撞车（分批生成时它看不到前面）
  const previous = (state.htmlSlides || []).slice(0, offset);
  const usedKinds = previous
    .map(item => (typeof detectSlideComponents === 'function' ? detectSlideComponents(item.html) : ''))
    .filter(Boolean);
  const rhythm = usedKinds.length
    ? `\n## 已经生成的前 ${usedKinds.length} 页用过的组件\n${usedKinds.map((k, i) => `第 ${i + 1} 页：${k}`).join('\n')}\n本次这几页请换用不同的组件与版式，不要和上面重复。`
    : '';

  const images = subset
    .map((slide, index) => {
      const block = buildImagePromptBlock(slide);
      return block ? `\n### 第 ${offset + index + 1} 页配图\n${block}` : '';
    })
    .filter(Boolean)
    .join('\n');

  const note = ($('#refNote')?.value || '').trim();
  const documents = typeof buildDocumentText === 'function' ? buildDocumentText() : '';

  return [
    `主题：${state.deckTopic || $('#deckTopic').value.trim() || '未命名汇报'}`,
    `场合：${state.deckAudience}`,
    `整本共 ${total} 页，本次生成第 ${offset + 1}–${offset + subset.length} 页`,
    note ? `\n## 用户的补充要求\n${note}` : '',
    documents ? `\n## 内容文档（据此撰写，不要照抄格式）\n${documents}` : '',
    rhythm,
    images,
    '\n## 页面大纲（用户已确认，标题与要点必须逐字采用）',
    ...lines
  ].filter(Boolean).join('\n');
}

function sanitizeSlideHtml(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son\w+\s*=\s*'[^']*'/gi, '');
}

// 模型返回可能是标准 JSON，也可能夹了代码块，都兼容
function parseSlidesPayload(text) {
  const raw = String(text || '').trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const data = JSON.parse(raw.slice(start, end + 1));
      if (Array.isArray(data.slides)) {
        return data.slides
          .map((item, index) => ({ title: item.title || `第 ${index + 1} 页`, html: sanitizeSlideHtml(item.html) }))
          .filter(item => item.html);
      }
    } catch { /* 继续尝试其它解析方式 */ }
  }
  const blocks = [...raw.matchAll(/```(?:html)?\s*([\s\S]*?)```/g)].map(match => match[1]);
  if (blocks.length) {
    return blocks.map((html, index) => ({ title: `第 ${index + 1} 页`, html: sanitizeSlideHtml(html) }));
  }
  return [];
}

async function callModelText(task, systemPrompt, userPrompt, options = {}) {
  const response = await fetch('/api/model-proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      baseUrl: task.baseUrl, apiKey: task.apiKey, provider: task.type,
      textModel: task.model, path: '/chat/completions', method: 'POST',
      body: {
        model: task.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      }
    })
  });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    throw new Error('本地未登录，先在浏览器打开 /signin-with-chatgpt 一次再重试');
  }
  if (!response.ok) {
    const hints = {
      400: '请求被拒绝，常见原因是模型名不匹配或该模型不支持当前参数',
      403: '密钥没有权限',
      404: '模型或接口路径不存在，检查模型名与 Base URL 是否以 /v1 结尾',
      429: '触发限流，稍后重试',
      502: '无法连接到上游服务'
    };
    const detail = [data?.error?.message || data?.error || '', data?.error?.detail || ''].filter(Boolean).join(' · ');
    const upstream = data?.error?.upstream ? ` · ${data.error.upstream}` : '';
    console.error('[model] 调用失败', {
      status: response.status,
      upstream: data?.error?.upstream,
      provider: task.name,
      model: task.model,
      systemChars: systemPrompt.length,
      userChars: userPrompt.length
    });
    throw new Error(`服务「${task.name}」· 模型「${task.model}」返回 ${response.status}${hints[response.status] ? `：${hints[response.status]}` : ''}${detail ? `（${detail}）` : ''}${upstream}`);
  }
  const reply = data?.choices?.[0]?.message?.content;
  if (!reply) throw new Error('模型没有返回内容');
  return reply;
}

/* ---------- 生成大纲 ---------- */

// 大纲的系统提示词正文在 prompts/outline.md

function parseOutlinePayload(text, pageCount) {
  const raw = String(text || '').trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  let data;
  try { data = JSON.parse(raw.slice(start, end + 1)); } catch { return null; }
  const rows = Array.isArray(data.slides) ? data.slides : null;
  if (!rows?.length) return null;

  return rows.slice(0, pageCount).map((row, index) => {
    const kind = ['cover', 'section', 'bullets', 'end'].includes(row.kind) ? row.kind : 'bullets';
    return {
      kind,
      title: String(row.title || `第 ${index + 1} 页`),
      lead: String(row.lead || ''),
      points: Array.isArray(row.points) ? row.points.map(String).slice(0, 6) : [],
      footer: `${String(index + 1).padStart(2, '0')} / ${rows.length}`
    };
  });
}

// 返回大纲数组；未配置或调用失败返回 null，由调用方回退到本地模板
async function generateOutline({ topic, audience, pagesMin, pagesMax, pagesAuto, style, density }) {
  const task = resolveTask('outline');
  if (!task) return null;
  const pageRule = pagesAuto
    ? `页数：必须在 ${pagesMin}–${pagesMax} 页之间，不能少于 ${pagesMin} 页；由你根据内容信息量在此区间内决定，不要为了凑数硬塞废话，但也不允许明显低于下限敷衍了事。`
    : `页数：必须在 ${pagesMin}–${pagesMax} 页之间，不能少于 ${pagesMin} 页，也不能超过 ${pagesMax} 页；由你按内容完整度在此区间内决定具体页数。`;
  try {
    const outlineSkill = await loadSkill('outline');
    const reply = await callModelText(task, outlineSkill.prompt, [
      `主题：${topic}`,
      `场合：${audience}`,
      pageRule,
      `视觉风格：${style}`,
      `内容密度：${density}`,
      '要求：每页要点写具体内容，能直接支撑讲稿，不要空泛。'
    ].join('\n'));
    const result = parseOutlinePayload(reply, pagesMax);
    if (result && result.length < pagesMin) {
      toast('大纲页数偏少', `模型只给了 ${result.length} 页，低于你要求的下限 ${pagesMin} 页，可以重新生成一次，或在大纲里点「新增页」手动补足。`);
    }
    return result;
  } catch (error) {
    toast('大纲生成失败', `${error.message}，已改用本地模板。`);
    return null;
  }
}

async function generateDeckHtml({ resume = false } = {}) {
  if (!state.slides.length) { toast('先生成大纲', '没有大纲就无法生成 HTML。'); return; }

  const button = $('#confirmOutlineBtn');
  const task = resolveTask('html');

  if (!task) {
    toast('未连接模型', '先用示意版式预览；连接模型后会按大纲生成真实 HTML。');
    state.htmlSlides = [];
    state.deckView = 'slide';
    $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item.dataset.deckView === 'slide'));
    syncDeckView();
    return;
  }

  const total = state.slides.length;
  // 续跑：已生成的页原样保留，只补后面的
  const startAt = resume ? Math.min((state.htmlSlides || []).length, total) : 0;
  if (startAt >= total) { toast('已经生成完了', '这版 HTML 已全部生成，如需重做请用手动重新生成。'); return; }

  button.disabled = true;
  button.textContent = '正在生成 HTML…';
  $('#deckStatus').classList.add('busy');
  $('#deckStatus span').textContent = resume ? `正在续跑（第 ${startAt + 1} 页起）` : '正在生成 HTML';
  showProgress(resume ? '正在读取已完成的部分…' : '正在整理大纲与文档…');

  try {
    setSlideRenderStyle(state.deckStyle); // 本次生成的风格从此锁定到渲染
    const systemPrompt = await buildSlideSystemPrompt();
    const CHUNK = state.slideChunkSize || 3;
    const chunks = [];
    for (let i = startAt; i < total; i += CHUNK) chunks.push({ offset: i, rows: state.slides.slice(i, i + CHUNK) });

    const collected = resume ? (state.htmlSlides || []).slice(0, startAt) : [];
    if (!resume) { state.htmlSlides = []; state.rawReplies = []; }
    const rawReplies = resume ? [...(state.rawReplies || [])] : [];
    if (!chunks.length) chunks.push({ offset: startAt, rows: state.slides.slice(startAt) });

    for (let c = 0; c < chunks.length; c++) {
      const { offset, rows } = chunks[c];
      const to = offset + rows.length;
      setProgressLabel(`正在生成第 ${offset + 1}–${to} 页（${c + 1}/${chunks.length}）`);
      const reply = await callModelText(task, systemPrompt, buildOutlineText(rows, offset, total));
      rawReplies.push(`===== 第 ${offset + 1}–${to} 页 =====\n${reply}`);
      const part = parseSlidesPayload(reply);
      if (!part.length) throw new Error(`第 ${offset + 1}–${to} 页返回无法解析`);
      collected.push(...part);
      state.rawReplies = rawReplies;
      // 每批完成就更新进度、缩略图并落盘——这一步是中断后能续跑的关键
      state.htmlSlides = collected.slice();
      if (c === 0 && !resume) {
        state.slideIndex = 0;
        state.deckView = 'slide';
        $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item.dataset.deckView === 'slide'));
        syncDeckView();
        renderHtmlSlide();
      }
      renderDeckThumbs();
      deckDraftSave({ immediate: true });
    }

    state.htmlSlides = collected;
    state.slideIndex = 0;
    renderDeckThumbs();
    syncDeckView();
    renderHtmlSlide();
    $('#deckStatus').classList.remove('busy');
    $('#deckStatus').classList.add('live');
    $('#deckStatus span').textContent = `${collected.length} 页 · HTML 已生成`;
    await deckDraftSave({ immediate: true });
    const savedTo = typeof saveTaskRun === 'function'
      ? await saveTaskRun('html', state.deckTopic, {
          'input.json': JSON.stringify({
            topic: state.deckTopic,
            audience: state.deckAudience,
            outline: state.slides.map(({ images, ...rest }) => ({ ...rest, images: (images || []).map(({ src, ...meta }) => meta) })),
            model: task.model,
            provider: task.name
          }, null, 2),
          'prompt.md': systemPrompt,
          'reply.txt': rawReplies.join('\n\n'),
          // 图片单独落盘，slides.json 里只留文件名，避免把 base64 撑进归档
          'slides.json': JSON.stringify(collected.map((item, index) => ({
            ...item,
            images: slideImages(state.slides[index]).map(({ src, ...meta }) => meta)
          })), null, 2),
          ...Object.fromEntries(
            state.slides.flatMap(slide => slideImages(slide).map(img => {
              const bytes = dataUrlToBytes(img.src);
              if (!bytes) return [];
              return [[`images/${img.id}-${wsSlug(img.name || img.id)}.${bytes.ext}`, bytes.data]];
            }))
          )
        })
      : null;
    toast('HTML 已生成', savedTo ? `共 ${collected.length} 页，已保存到 ${savedTo}` : `共 ${collected.length} 页，可逐页调整后导出。`);
  } catch (error) {
    $('#deckStatus').classList.remove('busy');
    $('#deckStatus span').textContent = 'HTML 生成失败';
    // 失败也要把已完成的批次存下来，下次能接着跑
    await deckDraftSave({ immediate: true });
    const done = state.htmlSlides?.length || 0;
    toast('生成失败', done ? `${error.message}；已完成的 ${done} 页已保存，可点「继续生成」接着跑。` : error.message);
  } finally {
    hideProgress();
    button.disabled = false;
    syncGenerateButton();
  }
}

/* ---------- 单页修订 ---------- */

// 每页保留最近几版 HTML，改坏了能退回上一版
const slideHistory = new Map();
const SLIDE_HISTORY_LIMIT = 5;

function pushSlideHistory(index, html) {
  if (!slideHistory.has(index)) slideHistory.set(index, []);
  const stack = slideHistory.get(index);
  stack.push(String(html || ''));
  if (stack.length > SLIDE_HISTORY_LIMIT) stack.shift();
}

function canUndoSlide(index = state.slideIndex) {
  return (slideHistory.get(index)?.length || 0) > 0;
}

// 修订的用户提示词：这一页的大纲 + 配图位置 + 当前 HTML + 用户这一句话。
// 图片仍然只传位置和说明，不传数据。
function buildReviseUserPrompt(index, instruction) {
  const slide = state.slides[index] || {};
  const item = state.htmlSlides[index] || {};
  const total = state.slides.length;
  const pack = typeof currentSlidePack === 'function' ? currentSlidePack() : null;

  const lines = [
    `主题：${state.deckTopic || '未命名汇报'}｜场合：${state.deckAudience || '—'}｜风格：${pack?.label || state.deckStyle}`,
    '',
    `## 本页大纲（第 ${index + 1} 页 / 共 ${total} 页）`,
    `标题：${slide.title || item.title || '未命名页面'}`,
    `页型：${slide.kind || 'bullets'}`
  ];
  if (slide.points?.length) lines.push('要点：', ...slide.points.map(point => `- ${point}`));

  const imageBlock = buildImagePromptBlock(slide);
  if (imageBlock) lines.push('', '## 本页配图', imageBlock);

  lines.push(
    '',
    '## 本页当前的 HTML',
    '```html',
    String(item.html || ''),
    '```',
    '',
    '## 用户的修改指令',
    String(instruction || '').trim()
  );
  return lines.join('\n');
}

// 模型可能裹了代码块或加了解释，只抠最外层那一段 <section>
function extractSlideSection(text) {
  const raw = String(text || '').trim();
  const fenced = /```(?:html)?\s*([\s\S]*?)```/i.exec(raw);
  const body = fenced ? fenced[1] : raw;
  const start = body.search(/<section\b/i);
  if (start < 0) return '';
  const end = body.toLowerCase().lastIndexOf('</section>');
  if (end <= start) return '';
  return sanitizeSlideHtml(body.slice(start, end + '</section>'.length)).trim();
}

async function reviseSlide(index = state.slideIndex, instruction = '') {
  const item = state.htmlSlides?.[index];
  if (!item) { toast('这一页还没生成', '先用「确认大纲，生成 HTML」把这一页做出来，再按指令微调。'); return false; }

  const text = String(instruction || '').trim();
  if (!text) { toast('先写一句改法', '例如「标题压缩到 12 个字以内」「把文字改成三栏卡片」。'); return false; }

  const task = resolveTask('html');
  if (!task) { toast('未连接模型', '连接模型后才能按指令重做这一页。'); return false; }

  const button = $('#reviseBtn');
  const status = $('#reviseStatus');
  if (button) button.disabled = true;
  if (status) status.textContent = '正在重做…';
  $('#deckStatus').classList.add('busy');
  showProgress(`正在按你的要求重做第 ${index + 1} 页…`);

  try {
    const systemPrompt = await buildReviseSystemPrompt(index + 1, state.slides.length);
    const userPrompt = buildReviseUserPrompt(index, text);
    const reply = await callModelText(task, systemPrompt, userPrompt);
    const html = extractSlideSection(reply);
    if (!html) throw new Error('模型返回里没有找到 <section class="slide">，本页保持原样');

    // 新版本把内容删掉太多，多半是模型理解跑偏，宁可不动
    const before = String(item.html || '').length;
    if (before > 400 && html.length < before * 0.35) {
      throw new Error('模型这次把内容删得太多了，没有应用');
    }

    pushSlideHistory(index, item.html);
    item.html = html;
    if (state.slides[index] && !state.slides[index].title) state.slides[index].title = item.title;

    renderHtmlSlide();
    renderDeckThumbs();
    syncReviseUndo();
    await deckDraftSave({ immediate: true });
    $('#deckStatus').classList.remove('busy');

    if (typeof saveTaskRun === 'function') {
      await saveTaskRun('revise', state.deckTopic, {
        'input.json': JSON.stringify({ page: index + 1, instruction: text, model: task.model, provider: task.name }, null, 2),
        'prompt.md': `${systemPrompt}\n\n---\n\n${userPrompt}`,
        'reply.txt': reply,
        'slide.html': html
      });
    }
    toast('已改好这一页', `第 ${index + 1} 页已按你的要求重做，其余页未动。`);
    return true;
  } catch (error) {
    $('#deckStatus').classList.remove('busy');
    toast('这一页没有改', error.message);
    return false;
  } finally {
    hideProgress();
    if (button) button.disabled = false;
    if (status) status.textContent = '';
  }
}

function undoSlideRevise(index = state.slideIndex) {
  const stack = slideHistory.get(index);
  if (!stack?.length) { toast('没有可撤销的修改', '这一页还没有被改过。'); return; }
  const item = state.htmlSlides[index];
  if (!item) return;
  item.html = stack.pop();
  renderHtmlSlide();
  renderDeckThumbs();
  syncReviseUndo();
  deckDraftSave();
  toast('已回到上一版', `第 ${index + 1} 页已还原。`);
}

function syncReviseUndo() {
  const btn = $('#reviseUndo');
  if (!btn) return;
  const depth = slideHistory.get(state.slideIndex)?.length || 0;
  btn.hidden = depth === 0;
  btn.textContent = depth ? `撤销上次修改（还剩 ${depth} 版）` : '撤销上次修改';
}

/* ---------- 渲染 ---------- */

function renderDeckThumbs() {
  const total = state.htmlSlides.length;
  if (!total) return;
  $('#thumbs').innerHTML = state.htmlSlides.map((item, index) => `
    <button type="button" class="thumb${index === state.slideIndex ? ' active' : ''}" data-thumb="${index}" aria-label="第 ${index + 1} 页：${esc(item.title)}">
      <b>${String(index + 1).padStart(2, '0')}</b>
      <span class="thumb-frame thumb-html"><i></i><em>${esc(item.title)}</em></span>
    </button>`).join('');
  $('#deckCount').textContent = String(total);
}

function fitHtmlFrame() {
  const wrap = $('#htmlFrameWrap');
  const frame = wrap?.querySelector('iframe');
  if (!wrap || !frame) return;
  const scale = Math.max(0.1, wrap.clientWidth / 1600);
  frame.style.transform = `scale(${scale})`;
  wrap.style.height = `${Math.round(900 * scale)}px`;
}

// 模型可能返回完整文档，也可能只返回 <section> 片段，统一包进干净的外壳。
// 风格包的画布不一定是 1600×900（可能是 1280×720 / 960×540），这里等比缩放到预览尺寸。
function wrapSlideHtml(html) {
  const raw = String(html || '');
  if (/<html[\s>]/i.test(raw)) return raw;
  const pack = typeof currentSlidePack === 'function' ? currentSlidePack() : null;
  const designCss = pack?.css || (typeof EMERGENCY_CSS === 'string' ? EMERGENCY_CSS : '');
  const canvasW = pack?.canvas?.w || 1600;
  const canvasH = pack?.canvas?.h || 900;
  const scale = 1600 / canvasW;
  const body = scale === 1
    ? raw
    : `<div style="width:${canvasW}px;height:${canvasH}px;transform:scale(${scale});transform-origin:0 0">${raw}</div>`;
  const slotCss = typeof SLOT_CSS === 'string' ? SLOT_CSS : '';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:#fff}body{width:1600px;height:900px;overflow:hidden}${designCss}\n${slotCss}</style></head><body>${body}</body></html>`;
}

// 一页的最终 HTML：先把用户配图注入占位，再包进风格外壳
function composeSlideHtml(html, slide) {
  return wrapSlideHtml(injectSlideImages(html, slide));
}

function renderHtmlSlide() {
  const item = state.htmlSlides[state.slideIndex];
  if (!item) return;
  const slide = state.slides[state.slideIndex];
  $('#slideHolder').innerHTML = `<div class="html-frame-wrap" id="htmlFrameWrap"><iframe class="html-frame" sandbox srcdoc="${esc(composeSlideHtml(item.html, slide))}" scrolling="no" title="第 ${state.slideIndex + 1} 页"></iframe></div>`;
  fitHtmlFrame();
  fillHtmlEditor();
  syncReviseUndo(); // 切页时撤销按钮要跟着这一页的历史走
  $$('#thumbs .thumb').forEach((thumb, index) => thumb.classList.toggle('active', index === state.slideIndex));
  // 风格包还没就绪时先用兜底样式顶上，加载完成后补渲染一次，避免切页时看到白板
  if (typeof currentSlidePack === 'function' && !currentSlidePack()) {
    loadStylePack(activeRenderStyle()).then(() => {
      if (state.htmlSlides[state.slideIndex]) renderHtmlSlide();
    });
  }
}

window.addEventListener('resize', () => { if (state.htmlSlides.length) fitHtmlFrame(); });

// 只做了一半时按钮变成「继续生成」，点下去只补后面的页
$('#confirmOutlineBtn').addEventListener('click', () => {
  const resume = $('#confirmOutlineBtn').dataset.resume === '1';
  generateDeckHtml({ resume });
});

// 单页修订：命令键 / Ctrl + Enter 也能直接提交
$('#reviseBtn')?.addEventListener('click', () => {
  reviseSlide(state.slideIndex, $('#reviseInput').value);
});
$('#reviseUndo')?.addEventListener('click', () => undoSlideRevise(state.slideIndex));
$('#reviseInput')?.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
    event.preventDefault();
    reviseSlide(state.slideIndex, $('#reviseInput').value);
  }
});
