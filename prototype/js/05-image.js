/* ============================ 图片产线 ============================ */

function updatePromptCount() {
  const len = $('#imagePrompt').value.length;
  $('#promptCount').textContent = `${len} / 1200`;
}
$('#imagePrompt').addEventListener('input', updatePromptCount);
updatePromptCount();

$('#styleChips').addEventListener('click', event => {
  const btn = event.target.closest('button[data-style]');
  if (!btn) return;
  state.style = btn.dataset.style;
  $$('#styleChips button').forEach(item => item.classList.toggle('active', item === btn));
});

$('#ratioSeg').addEventListener('click', event => {
  const btn = event.target.closest('button[data-ratio]');
  if (!btn) return;
  state.ratio = btn.dataset.ratio;
  $$('#ratioSeg button').forEach(item => item.classList.toggle('active', item === btn));
});

$('#countStepper').addEventListener('click', event => {
  const btn = event.target.closest('button[data-step]');
  if (!btn) return;
  state.count = Math.min(4, Math.max(1, state.count + Number(btn.dataset.step)));
  $('#countValue').textContent = state.count;
});

$('#stageView').addEventListener('click', event => {
  const btn = event.target.closest('button[data-canvas]');
  if (!btn) return;
  state.canvas = btn.dataset.canvas;
  $$('#stageView button').forEach(item => item.classList.toggle('active', item === btn));
  $('#results').classList.toggle('focus', state.canvas === 'focus');
});

$('#polishBtn').addEventListener('click', async () => {
  const prompt = $('#imagePrompt').value.trim();
  if (!prompt) { toast('先写一句提示词', '哪怕只有一句中文也可以。'); $('#imagePrompt').focus(); return; }

  const task = resolveTask('optimizer');
  if (task) {
    $('#polishBtn').textContent = '润色中…';
    try {
      const response = await fetch('/api/model-proxy', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseUrl: task.baseUrl, apiKey: task.apiKey, provider: task.type,
          textModel: task.model, path: '/chat/completions', method: 'POST',
          body: {
            model: task.model,
            messages: [
              { role: 'system', content: '你是科研插图的提示词工程师。把用户的描述改写成一条英文生图提示词，保留科学术语，说明构图、配色、标注语言与风格，只输出提示词本身。' },
              { role: 'user', content: prompt }
            ]
          }
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message || '模型服务返回错误');
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('模型没有返回内容');
      $('#imagePrompt').value = text;
      updatePromptCount();
      toast('已润色提示词', '沿用你的术语，补全了构图与配色约束。');
    } catch (error) {
      toast('润色失败', error.message);
    } finally {
      $('#polishBtn').textContent = '润色';
    }
    return;
  }

  const suffix = /[一-龥]/.test(prompt)
    ? '。输出为期刊插图风格：主体结构清晰，三层信息层次，青绿主色 #0C8A72，橙色强调 #C9603B，浅色背景，细线标注，无写实照片质感，无多余装饰文字。'
    : ' Publication-quality scientific figure: clear hierarchy, teal (#0C8A72) primary with orange (#C9603B) emphasis, light background, thin-line labels, no photographic texture, no decorative text.';
  $('#imagePrompt').value = prompt + suffix;
  updatePromptCount();
  toast('已补全描述', '未连接文本模型，这里用的是本地模板；连接后可按模型润色。');
});

function resultCard(item, index) {
  const ar = item.ratio ? `${Number(item.ratio.split('x')[0])} / ${Number(item.ratio.split('x')[1])}` : '3 / 2';
  const art = item.src
    ? `<img src="${item.src}" alt="生成结果 ${index + 1}" />`
    : item.svg;
  return `<figure class="result-card" data-result="${index}">
    <div class="result-art" style="--ar:${ar}">
      ${art}
      <span class="tag">${item.live ? '模型输出' : '示意预览'}</span>
    </div>
    <figcaption class="result-meta">
      <span>方案 ${String.fromCharCode(65 + index)} · <b>${esc(item.styleName || '期刊插图')}</b></span>
      <span class="dim">${esc(item.ratio || '1536×1024')}</span>
      <button type="button" data-act="like" aria-label="收藏方案 ${String.fromCharCode(65 + index)}">♡</button>
      <button type="button" data-act="download" aria-label="下载方案 ${String.fromCharCode(65 + index)}">↓</button>
    </figcaption>
  </figure>`;
}

const STYLE_NAMES = { journal: '期刊插图', mechanism: '机制示意', infographic: '信息图', render: '三维渲染', sketch: '手绘草图' };

function renderResults(items) {
  const results = $('#results');
  $('#stageEmpty').hidden = true;
  results.hidden = false;
  results.classList.toggle('focus', state.canvas === 'focus');
  results.innerHTML = items.map((item, index) => resultCard(item, index)).join('');
  $('#stageMeta').textContent = `${items.length} 张 · ${items[0]?.live ? '模型输出' : '示意图预览'}`;
  $('#downloadAll').disabled = false;
}

function renderSkeletons(count) {
  const results = $('#results');
  $('#stageEmpty').hidden = true;
  results.hidden = false;
  results.classList.toggle('focus', state.canvas === 'focus');
  results.innerHTML = Array.from({ length: count }, () => `
    <div class="result-card">
      <div class="result-art" style="--ar:${state.ratio.split('x')[0] / state.ratio.split('x')[1]}"><div class="skeleton"></div></div>
      <div class="result-meta"><span>正在构图…</span></div>
    </div>`).join('');
  $('#stageMeta').textContent = `生成中 · ${count} 张`;
  $('#downloadAll').disabled = true;
}

async function requestImages(prompt, count) {
  const task = resolveTask('image');
  if (!task) throw new Error('未配置图片生成模型');
  const response = await fetch('/api/model-proxy', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      baseUrl: task.baseUrl, apiKey: task.apiKey, provider: task.type,
      imageModel: task.model, path: '/images/generations', method: 'POST',
      body: {
        model: task.model,
        prompt,
        n: count,
        size: state.ratio,
        quality: $('#imageQuality').value
      }
    })
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || `模型服务返回 ${response.status}`);
  const rows = Array.isArray(data?.data) ? data.data : [];
  return rows.map(row => (row.b64_json ? `data:image/png;base64,${row.b64_json}` : row.url)).filter(Boolean);
}

$('#imageForm').addEventListener('submit', async event => {
  event.preventDefault();
  const prompt = $('#imagePrompt').value.trim();
  if (!prompt) { toast('先写一句提示词', '描述结构、主体和配色，生成会更稳定。'); $('#imagePrompt').focus(); return; }

  const button = $('#generateBtn');
  const task = resolveTask('image');
  button.disabled = true;
  $('#imageStatus').classList.add('busy');
  $('#imageStatus span').textContent = '正在生成';
  renderSkeletons(state.count);

  let urls = null;
  if (task) {
    try { urls = await requestImages(prompt, state.count); }
    catch (error) { toast('模型调用失败', `${error.message}。已改用示意图预览。`); }
  }

  await wait(700);
  const items = urls?.length
    ? urls.map(src => ({ src, live: true, ratio: state.ratio, styleName: STYLE_NAMES[state.style] }))
    : Array.from({ length: state.count }, (_, index) => ({
        svg: makeFigure(prompt, state.style, state.ratio, index),
        live: false, ratio: state.ratio, styleName: STYLE_NAMES[state.style], prompt
      }));

  renderResults(items);
  if (typeof saveTaskRun === 'function') {
    saveTaskRun('image', prompt.slice(0, 24), {
      'prompt.md': prompt,
      'meta.json': JSON.stringify({ ratio: state.ratio, style: state.style, count: state.count, live: Boolean(urls?.length), model: task?.model || null, provider: task?.name || null, sources: (urls || []).map(src => String(src).startsWith('data:') ? '(data URL，未落盘)' : src) }, null, 2)
    });
  }
  state.history.unshift({ prompt, ratio: state.ratio, style: state.style, items });
  renderFilmstrip();
  addToLibrary(items, prompt);

  button.disabled = false;
  $('#imageStatus').classList.remove('busy');
  const live = Boolean(urls?.length);
  $('#imageStatus').classList.toggle('live', live || Boolean(config?.apiKey && config?.baseUrl));
  $('#imageStatus span').textContent = live ? '已连接模型' : (config?.apiKey ? '模型未返回图像' : '示意图预览');
  if (!live) toast('已生成示意图', config?.apiKey ? '接口没有返回图像，先用本地示意图占位。' : '未连接模型，画面为本地生成的结构示意。');
});

$('#generateBtn').addEventListener('click', () => $('#imageForm').requestSubmit());
$('#imagePrompt').addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    $('#imageForm').requestSubmit();
  }
});

function renderFilmstrip() {
  const strip = $('#filmstrip');
  const entries = state.history.slice(0, 8);
  strip.innerHTML = entries.map((entry, index) => {
    const first = entry.items[0];
    const thumb = first?.src ? `<img src="${first.src}" alt="" />` : first?.svg || '';
    return `<button type="button" class="film-item${index === 0 ? ' active' : ''}" data-history="${index}" title="${esc(entry.prompt.slice(0, 40))}">${thumb}<span>${esc(entry.prompt.slice(0, 12) || '生成结果')}</span></button>`;
  }).join('');

  $$('#filmstrip .film-item').forEach(button => {
    button.addEventListener('click', () => {
      const entry = state.history[Number(button.dataset.history)];
      if (!entry) return;
      $$('#filmstrip .film-item').forEach(item => item.classList.toggle('active', item === button));
      $('#imagePrompt').value = entry.prompt;
      updatePromptCount();
      renderResults(entry.items);
    });
  });
}

$('#results').addEventListener('click', event => {
  const button = event.target.closest('button[data-act]');
  if (!button) return;
  const card = button.closest('.result-card');
  const index = card.dataset.result;

  if (button.dataset.act === 'like') {
    const on = button.classList.toggle('on');
    button.textContent = on ? '♥' : '♡';
    toast(on ? '已收藏到素材库' : '已取消收藏', on ? '生成参数一起保存。' : '');
    if (on) {
      const art = card.querySelector('.result-art');
      state.library.unshift({
        id: `gen-${Date.now()}`, type: 'image', title: `生成结果 ${String.fromCharCode(65 + Number(index))}`,
        meta: `${STYLE_NAMES[state.style]} · ${state.ratio}`, favorite: true,
        svg: art.querySelector('svg')?.outerHTML || '', src: art.querySelector('img')?.src || ''
      });
      renderLibrary();
    }
    return;
  }

  if (button.dataset.act === 'download') {
    const art = card.querySelector('.result-art');
    const img = art.querySelector('img');
    const svg = art.querySelector('svg');
    if (img?.src) {
      const link = document.createElement('a');
      link.href = img.src; link.download = `promptatlas-${Date.now()}.png`;
      link.click(); toast('已开始下载', '图片来自模型输出。');
    } else if (svg) {
      const blob = new Blob([svg.outerHTML], { type: 'image/svg+xml' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `promptatlas-${Date.now()}.svg`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      toast('已下载矢量示意', 'SVG 可继续在 Figma 或 Illustrator 里改。');
    }
  }
});

$('#downloadAll').addEventListener('click', () => {
  const first = $('#results .result-art svg, #results .result-art img');
  if (!first) return;
  const link = document.createElement('a');
  const isImg = first.tagName === 'IMG';
  link.download = `promptatlas-${Date.now()}.${isImg ? 'png' : 'svg'}`;
  link.href = isImg ? first.src : URL.createObjectURL(new Blob([first.outerHTML], { type: 'image/svg+xml' }));
  link.click();
  toast('已开始下载', '当前原型一次导出第一张，完整批量导出待接入。');
});

function addToLibrary(items, prompt) {
  const first = items[0];
  state.library.unshift({
    id: `gen-${Date.now()}`, type: 'image',
    title: prompt.slice(0, 18) || '未命名图片',
    meta: `${STYLE_NAMES[state.style]} · ${state.ratio}`,
    svg: first.svg || '', src: first.src || '', ratio: state.ratio
  });
  renderLibrary();
}

