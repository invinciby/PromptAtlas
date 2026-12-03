/* ============================ 幻灯片产线 ============================ */

/* ---------- 页数区间 ---------- */

function readPages() {
  const auto = $('#deckPagesAuto').checked;
  const min = Math.max(3, Math.min(40, Number($('#deckPagesMin').value) || 8));
  const max = Math.max(min, Math.min(40, Number($('#deckPagesMax').value) || 14));
  return { auto, min, max };
}

function syncPagesLabel() {
  const { auto, min, max } = readPages();
  $('#pagesValue').textContent = auto ? '由模型决定' : `${min} – ${max}`;
  $('#deckPagesMin').disabled = auto;
  $('#deckPagesMax').disabled = auto;
}

['#deckPagesMin', '#deckPagesMax'].forEach(sel => {
  $(sel).addEventListener('input', syncPagesLabel);
  $(sel).addEventListener('blur', () => {
    const { min, max } = readPages();
    $('#deckPagesMin').value = String(min);
    $('#deckPagesMax').value = String(max);
    syncPagesLabel();
  });
});
$('#deckPagesAuto').addEventListener('change', syncPagesLabel);
syncPagesLabel();

$('#deckStyles').addEventListener('click', event => {
  const btn = event.target.closest('button[data-deck-style]');
  if (!btn) return;
  state.deckStyle = btn.dataset.deckStyle;
  $$('#deckStyles button').forEach(item => item.classList.toggle('active', item === btn));
});

$('#densitySeg').addEventListener('click', event => {
  const btn = event.target.closest('button[data-density]');
  if (!btn) return;
  state.density = btn.dataset.density;
  $$('#densitySeg button').forEach(item => item.classList.toggle('active', item === btn));
});

$('#deckViewSeg').addEventListener('click', event => {
  const btn = event.target.closest('button[data-deck-view]');
  if (!btn) return;
  state.deckView = btn.dataset.deckView;
  $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item === btn));
  syncDeckView();
  if (state.deckView === 'slide') renderActiveSlide();
});

function syncDeckView() {
  const has = state.slides.length > 0;
  const view = state.deckView;
  $('#htmlStage').hidden = !has || view !== 'slide';
  $('#outlineList').hidden = !has || view !== 'outline';
  $('#outlineToolbar').hidden = !has || view !== 'outline';
  $('#pptxStage').hidden = !has || view !== 'pptx';
  $('#deckEmpty').hidden = has;
  $('#confirmOutlineBtn').hidden = state.deckMode !== 'topic' || view !== 'outline';
  $('#confirmOutlineBtn').disabled = !has;
  $('#exportBtn').disabled = !has || view === 'outline';
  $('#exportBtn').hidden = has && view === 'outline';
  // HTML 导出只依赖已经生成的页面，有 HTML 就能导，不看当前在哪个标签
  $('#exportHtmlBtn').disabled = !(state.htmlSlides?.length);
  $('#exportHtmlBtn').hidden = !has || view === 'outline';
  if (has) fillHtmlEditor();
  syncGenerateButton();
  const stepKey = !has ? (state.deckMode === 'ref' ? 'upload' : 'content')
    : view === 'outline' ? (state.deckMode === 'ref' ? 'rebuild' : 'outline')
    : view === 'slide' ? 'edit' : 'export';
  syncFlowSteps(stepKey);
}

// 生成按钮的文案随进度变化：没生成过是「生成」，只做了一半是「继续生成剩余页」
function syncGenerateButton() {
  const btn = $('#confirmOutlineBtn');
  if (!btn) return;
  const total = state.slides.length;
  const done = (state.htmlSlides || []).length;
  btn.dataset.resume = '0';
  if (!total) { btn.textContent = '确认大纲，生成 HTML'; btn.disabled = true; return; }
  if (done > 0 && done < total) {
    btn.textContent = `继续生成（第 ${done + 1}–${total} 页）`;
    btn.dataset.resume = '1';
  } else if (done >= total) {
    btn.textContent = '重新生成全部';
  } else {
    btn.textContent = '确认大纲，生成 HTML';
  }
}

function syncFlowSteps(activeKey) {
  const list = $(`.flow-steps[data-flow="${state.deckMode}"]`);
  if (!list) return;
  const items = [...list.querySelectorAll('li')];
  const activeIndex = Math.max(0, items.findIndex(li => li.dataset.step === activeKey));
  items.forEach((li, index) => {
    li.classList.toggle('active', index === activeIndex);
    li.classList.toggle('done', index < activeIndex);
  });
}

state.deckMode = 'ref';

function setDeckMode(mode) {
  state.deckMode = mode === 'topic' ? 'topic' : 'ref';
  const isRef = state.deckMode === 'ref';
  $$('#deckMode button').forEach(btn => btn.classList.toggle('active', btn.dataset.deckMode === state.deckMode));
  $$('.flow-steps').forEach(list => { list.hidden = list.dataset.flow !== state.deckMode; });
  $('#refPanel').hidden = !isRef;
  $('#deckForm').hidden = isRef;
  $('#deckBench').dataset.mode = state.deckMode;
  $('#flowHint').textContent = isRef
    ? '优化 PPT：上传现有 PPT 截图或参考图，先转成 HTML 重构，调整满意后再生成可编辑 PPTX。'
    : '生成 PPT：输入主题或上传内容文档，先生成大纲，确认后生成 HTML，再生成可编辑 PPTX。';
  $('#deckEmptyText').textContent = isRef
    ? '上传参考图（可附内容文档），点「转为 HTML 重构」。'
    : '在左侧输入主题或上传内容文档，先生成大纲。';
  syncDeckView();
}

$('#deckMode').addEventListener('click', event => {
  const btn = event.target.closest('button[data-deck-mode]');
  if (btn) setDeckMode(btn.dataset.deckMode);
});

/* 确认按钮绑定在 js/14-htmlgen.js 中（走真实的模型生成） */

$('#refFiles').addEventListener('change', event => {
  const files = [...event.target.files].filter(file => file.type.startsWith('image/')).slice(0, 12);
  $('#refList').innerHTML = files.map(file => `<img alt="${esc(file.name)}" src="${URL.createObjectURL(file)}" />`).join('');
  $('#refRebuildBtn').disabled = !files.length;
  $('#refRebuildBtn small').textContent = files.length ? `已选 ${files.length} 张` : '需先上传图片';
});

/* ---------- 内容文档 ---------- */

state.docs = { topic: [], ref: [] };

const TEXT_DOCS = /\.(txt|md|markdown|csv|json)$/i;

function readAsText(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve('');
    reader.readAsText(file);
  });
}

async function loadDocFiles(input) {
  const scope = input.id === 'refDocs' ? 'ref' : 'topic';
  const files = [...input.files].slice(0, 6);
  const rows = [];
  for (const file of files) {
    const parsed = TEXT_DOCS.test(file.name);
    rows.push({ name: file.name, text: parsed ? (await readAsText(file)).slice(0, 20000) : '' });
  }
  state.docs[scope] = rows;
  $(`#${input.dataset.docList}`).innerHTML = rows.map(row => `
    <span class="doc-chip" title="${esc(row.name)}">
      <i>${esc((row.name.split('.').pop() || '').toUpperCase().slice(0, 4))}</i>
      <b>${esc(row.name)}</b>
      <em>${row.text ? '已读取' : '未解析'}</em>
    </span>`).join('');
}

$$('input[data-doc-list]').forEach(input => {
  input.addEventListener('change', () => loadDocFiles(input));
});

// 把上传文档拼成提示词里的一段；docx/pdf 暂不解析，只报文件名
function buildDocumentText() {
  const rows = [...state.docs.topic, ...state.docs.ref].filter(Boolean);
  if (!rows.length) return '';
  return rows.map(row => row.text
    ? `【${row.name}】\n${row.text}`
    : `【${row.name}】\n（该格式暂未解析，请依据主题与大纲撰写，文件名仅供参考）`
  ).join('\n\n');
}

$('#editApply').addEventListener('click', () => {
  if (state.htmlSlides?.length) {
    const item = state.htmlSlides[state.slideIndex];
    if (!item) return;
    const code = $('#editCode').value.trim();
    if (!code) { toast('源码为空', '没有可应用的内容。'); return; }
    item.html = sanitizeSlideHtml(code);
    if ($('#editTitle').value.trim()) item.title = $('#editTitle').value.trim();
    renderHtmlSlide();
    renderDeckThumbs();
    toast('已应用到本页', `第 ${state.slideIndex + 1} 页已更新。`);
    return;
  }
  toast('已应用到本页', '演示：真实写回将在接入后生效。');
});
$('#editRevert').addEventListener('click', () => toast('已还原本页', '演示：还原逻辑待接入。'));
$('#htmlEditTabs').addEventListener('click', event => {
  const btn = event.target.closest('button[data-edit]');
  if (!btn) return;
  $$('#htmlEditTabs button').forEach(item => item.classList.toggle('active', item === btn));
  $$('[data-edit-pane]').forEach(pane => { pane.hidden = pane.dataset.editPane !== btn.dataset.edit; });
});

$('#refRebuildBtn').addEventListener('click', () => {
  const topic = $('#deckTopic').value;
  state.slides = buildDeck({ topic: topic || '参考图重构', audience: state.deckAudience, pages: Math.max(3, $$('#refList img').length), density: state.density, style: state.deckStyle });
  state.slideIndex = 0;
  state.deckView = 'slide';
  $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item.dataset.deckView === 'slide'));
  renderDeck();
});

function fillHtmlEditor() {
  if (state.htmlSlides?.length) {
    const item = state.htmlSlides[state.slideIndex];
    if (!item) return;
    $('#editTitle').value = item.title || '';
    $('#editBody').value = '';
    $('#editCode').value = item.html || '';
    return;
  }
  const slide = state.slides[state.slideIndex];
  if (!slide) return;
  const body = slide.points ? slide.points.join('\n') : (slide.lead || slide.quote || '');
  $('#editTitle').value = slide.title || '';
  $('#editBody').value = body;
  $('#editCode').value = $('#slideHolder .slide')?.outerHTML || '';
}

function renderSlide() {
  const slide = state.slides[state.slideIndex];
  if (!slide) return;
  $('#slideHolder').innerHTML = renderSlideMarkup(slide, state.slideIndex, state.slides.length);
  fillHtmlEditor();
  $$('#thumbs .thumb').forEach((thumb, index) => thumb.classList.toggle('active', index === state.slideIndex));
}

// 有模型生成的 HTML 就渲染 HTML，否则回退到示意版式
function renderActiveSlide() {
  if (state.htmlSlides?.length) { renderHtmlSlide(); return; }
  renderSlide();
}

/* ---------- 单页配图 ---------- */

function renderSlideImageBar(index, slide) {
  const images = Array.isArray(slide?.images) ? slide.images : [];
  const chips = images.map(img => `
      <div class="img-chip" data-img-id="${esc(img.id)}">
        <img src="${esc(img.src || '')}" alt="${esc(img.name || '')}" />
        <div class="img-chip-meta">
          <select class="img-pos" data-img-pos="${esc(img.id)}" aria-label="图片位置">
            ${Object.entries(IMAGE_POSITIONS).map(([value, pos]) =>
              `<option value="${value}"${(img.position || 'right') === value ? ' selected' : ''}>${esc(pos.label)}</option>`).join('')}
          </select>
          <input class="img-cap" data-img-cap="${esc(img.id)}" type="text" value="${esc(img.caption || '')}" placeholder="图注（可留空，交给模型写）" />
        </div>
        <button type="button" class="img-del" data-img-del="${esc(img.id)}" title="移除这张图">✕</button>
      </div>`).join('');

  const full = images.length >= SLIDE_IMAGE_LIMIT;
  return `<div class="outline-images" data-images="${index}">
      ${chips}
      <div class="img-actions">
        <button type="button" class="img-add" data-img-upload="${index}"${full ? ' disabled' : ''}>＋ 配图</button>
        <button type="button" class="img-lib" data-img-library="${index}"${full ? ' disabled' : ''}>素材库</button>
        ${full ? `<small>每页最多 ${SLIDE_IMAGE_LIMIT} 张</small>` : ''}
      </div>
    </div>`;
}

// 当前正在为哪一页挑图（文件选择器、素材库弹层共用）
let imageTargetSlide = 0;

function slideImageCount(slide) {
  return Array.isArray(slide?.images) ? slide.images.length : 0;
}

function addSlideImage(index, image) {
  const slide = state.slides[index];
  if (!slide) return false;
  if (!Array.isArray(slide.images)) slide.images = [];
  if (slide.images.length >= SLIDE_IMAGE_LIMIT) {
    toast('这页已经有图了', `每页最多 ${SLIDE_IMAGE_LIMIT} 张，先移除一张再加。`);
    return false;
  }
  const id = `img${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
  slide.images.push({ id, name: image.name || '配图', src: image.src, position: image.position || 'right', caption: image.caption || '' });
  return true;
}

function readFileAsDataUrl(file) {
  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

function renderDeck() {
  const total = state.slides.length;
  $('#slideHolder').innerHTML = renderSlideMarkup(state.slides[state.slideIndex], state.slideIndex, total);
  $('#thumbs').innerHTML = state.slides.map((slide, index) => `
    <button type="button" class="thumb${index === state.slideIndex ? ' active' : ''}" data-thumb="${index}" aria-label="第 ${index + 1} 页：${esc(slide.title || '')}">
      <b>${String(index + 1).padStart(2, '0')}</b>
      <span class="thumb-frame">${renderSlideMarkup(slide, index, total, { mini: true })}</span>
    </button>`).join('');

  $('#outlineList').innerHTML = state.slides.map((slide, index) => `
    <div class="outline-row${index === state.slideIndex ? ' active' : ''}" data-outline="${index}">
      <b>${String(index + 1).padStart(2, '0')}</b>
      <div class="outline-edit">
        <input class="outline-title" type="text" value="${esc(slide.title || '')}" placeholder="页面标题" />
        <textarea class="outline-points" rows="2" placeholder="要点，每行一条">${esc((slide.points || []).join('\n'))}</textarea>
        ${renderSlideImageBar(index, slide)}
      </div>
      <div class="outline-tools">
        <select class="outline-kind" aria-label="页型">
          ${[['cover', '封面'], ['section', '章节'], ['bullets', '要点'], ['end', '结尾']]
            .map(([value, label]) => `<option value="${value}"${(slide.kind || 'bullets') === value ? ' selected' : ''}>${label}</option>`).join('')}
        </select>
        <button type="button" data-up title="上移">↑</button>
        <button type="button" data-down title="下移">↓</button>
        <button type="button" data-del title="删除本页">✕</button>
      </div>
    </div>`).join('');

  $('#deckCount').textContent = String(total);
  $('#deckMeta').textContent = `${total} 页 · ${state.deckAudience}`;
  $('#presentBtn').disabled = false;
  $('#copyOutline').disabled = false;
  $('#exportBtn').disabled = false;
  $('#exportHtmlBtn').disabled = !(state.htmlSlides?.length);
  syncDeckView();
}

$('#thumbs').addEventListener('click', event => {
  const btn = event.target.closest('[data-thumb]');
  if (!btn) return;
  state.slideIndex = Number(btn.dataset.thumb);
  state.deckView = 'slide';
  $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item.dataset.deckView === 'slide'));
  renderActiveSlide();
  syncDeckView();
});

$('#outlineList').addEventListener('click', event => {
  if (event.target.closest('input, textarea')) return;
  const btn = event.target.closest('[data-outline]');
  if (!btn) return;
  state.slideIndex = Number(btn.dataset.outline);
  $$('#outlineList .outline-row').forEach(row => row.classList.toggle('active', row === btn));
  renderActiveSlide();
});

/* ---------- 自定义大纲 ---------- */

function blankSlide(index = 0) {
  return { kind: index === 0 ? 'cover' : 'bullets', title: '', lead: '', points: [] };
}

function refreshOutline() {
  if (!state.slides.length) {
    state.deckView = 'outline';
    syncDeckView();
    return;
  }
  state.slideIndex = Math.min(state.slideIndex, state.slides.length - 1);
  renderDeck();
  state.deckView = 'outline';
  $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item.dataset.deckView === 'outline'));
  syncDeckView();
}

$('#customOutlineBtn').addEventListener('click', () => {
  state.slides = [blankSlide(0), blankSlide(1), blankSlide(2)];
  state.slideIndex = 0;
  state.deckTopic = $('#deckTopic').value.trim() || '自定义大纲';
  $('#deckStatus').classList.add('live');
  $('#deckStatus span').textContent = `${state.slides.length} 页 · 自定义大纲`;
  refreshOutline();
  const first = $('#outlineList .outline-title');
  if (first) first.focus();
  toast('已切换到自定义大纲', '直接填写标题与要点；需要更多页就点「新增页」。');
});

$('#addOutlinePage').addEventListener('click', () => {
  state.slides.push(blankSlide(state.slides.length));
  refreshOutline();
});

$('#outlineList').addEventListener('click', event => {
  const row = event.target.closest('[data-outline]');
  if (!row) return;
  const index = Number(row.dataset.outline);

  /* 配图操作：不触发「选中这一页」 */
  const uploadBtn = event.target.closest('[data-img-upload]');
  if (uploadBtn) {
    imageTargetSlide = Number(uploadBtn.dataset.imgUpload);
    $('#slideImageInput')?.click();
    return;
  }
  const libBtn = event.target.closest('[data-img-library]');
  if (libBtn) {
    imageTargetSlide = Number(libBtn.dataset.imgLibrary);
    openImagePicker();
    return;
  }
  const delBtn = event.target.closest('[data-img-del]');
  if (delBtn) {
    const slide = state.slides[index];
    const id = delBtn.dataset.imgDel;
    if (slide?.images) {
      slide.images = slide.images.filter(img => img.id !== id);
      renderDeck();
      deckDraftSave();
    }
    return;
  }

  if (event.target.closest('[data-del]')) {
    state.slides.splice(index, 1);
    if (!state.slides.length) state.slides.push(blankSlide(0));
    refreshOutline();
    return;
  }
  if (event.target.closest('[data-up]')) {
    if (index === 0) return;
    [state.slides[index - 1], state.slides[index]] = [state.slides[index], state.slides[index - 1]];
    state.slideIndex = index - 1;
    refreshOutline();
    return;
  }
  if (event.target.closest('[data-down]')) {
    if (index >= state.slides.length - 1) return;
    [state.slides[index + 1], state.slides[index]] = [state.slides[index], state.slides[index + 1]];
    state.slideIndex = index + 1;
    refreshOutline();
  }
});

$('#outlineList').addEventListener('change', event => {
  const row = event.target.closest('[data-outline]');
  if (!row) return;
  const slide = state.slides[Number(row.dataset.outline)];
  if (!slide) return;

  if (event.target.classList.contains('outline-kind')) {
    slide.kind = event.target.value;
    deckDraftSave();
    return;
  }
  if (event.target.classList.contains('img-pos')) {
    const img = (slide.images || []).find(item => item.id === event.target.dataset.imgPos);
    if (img) { img.position = event.target.value; deckDraftSave(); }
  }
});

// 大纲就地编辑：改完直接写回 state.slides，并自动落盘
$('#outlineList').addEventListener('input', event => {
  const row = event.target.closest('[data-outline]');
  if (!row) return;
  const slide = state.slides[Number(row.dataset.outline)];
  if (!slide) return;

  if (event.target.classList.contains('outline-title')) {
    slide.title = event.target.value;
    deckDraftSave();
  }
  if (event.target.classList.contains('outline-points')) {
    slide.points = event.target.value.split('\n').map(line => line.trim()).filter(Boolean);
    deckDraftSave();
  }
  if (event.target.classList.contains('img-cap')) {
    const img = (slide.images || []).find(item => item.id === event.target.dataset.imgCap);
    if (img) { img.caption = event.target.value; deckDraftSave(); }
  }
});

/* ---------- 配图：本地文件 ---------- */

$('#slideImageInput')?.addEventListener('change', async event => {
  const files = [...event.target.files].filter(file => file.type.startsWith('image/'));
  event.target.value = '';
  if (!files.length) return;
  let added = 0;
  for (const file of files) {
    const src = await readFileAsDataUrl(file);
    if (!src) continue;
    if (!addSlideImage(imageTargetSlide, { name: file.name, src })) break;
    added += 1;
  }
  if (added) {
    renderDeck();
    deckDraftSave();
    toast('已加入配图', `第 ${imageTargetSlide + 1} 页已加入 ${added} 张图，可调整位置和图注。`);
  }
});

$('#deckForm').addEventListener('submit', async event => {
  event.preventDefault();
  const topic = $('#deckTopic').value.trim();
  if (!topic) { toast('先写一个主题', '一句话说明你要讲什么即可。'); $('#deckTopic').focus(); return; }

  const button = $('#deckBtn');
  const { auto, min, max } = readPages();
  const pages = max;
  button.disabled = true;
  $('#deckStatus').classList.add('busy');
  $('#deckStatus span').textContent = '正在编排';
  $('#deckMeta').textContent = '正在拆分结构…';

  showProgress('正在生成大纲…');
  await wait(620);
  const outline = await generateOutline({
    topic, pagesMin: min, pagesMax: max, pagesAuto: auto,
    audience: $('#deckAudience').value,
    density: state.density,
    style: state.deckStyle
  });
  state.slides = outline || buildDeck({
    topic, pages,
    audience: $('#deckAudience').value,
    density: state.density,
    style: state.deckStyle
  });
  state.deckTopic = topic;
  state.deckAudience = $('#deckAudience').value;
  state.slideIndex = 0;
  state.deckView = 'outline';
  $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item.dataset.deckView === 'outline'));

  renderDeck();
  button.disabled = false;
  $('#deckStatus').classList.remove('busy');
  $('#deckStatus').classList.add('live');
  $('#deckStatus span').textContent = `${state.slides.length} 页 · 大纲待确认`;
  hideProgress();
  if (typeof saveTaskRun === 'function') {
    saveTaskRun('outline', topic, {
      'input.json': JSON.stringify({ topic, audience: state.deckAudience, pages: { auto, min, max }, style: state.deckStyle, density: state.density, source: outline ? 'model' : 'local-template' }, null, 2),
      'outline.json': JSON.stringify(state.slides, null, 2)
    });
  }
  toast('大纲已生成', `共 ${state.slides.length} 页${outline ? '（模型生成）' : '（本地模板）'}，调整后点「确认大纲，生成 HTML」。`);
});

$('#presentBtn').addEventListener('click', () => {
  if (!state.slides.length) return;
  $('#present').hidden = false;
  renderPresent();
});

function renderPresent() {
  const slide = state.slides[state.slideIndex];
  if (!slide) return;
  $('#presentStage').innerHTML = renderSlideMarkup(slide, state.slideIndex, state.slides.length);
  $('#presentCount').textContent = `${state.slideIndex + 1} / ${state.slides.length}`;
}

$('#presentPrev').addEventListener('click', () => {
  state.slideIndex = (state.slideIndex - 1 + state.slides.length) % state.slides.length;
  renderPresent(); renderSlide();
});
$('#presentNext').addEventListener('click', () => {
  state.slideIndex = (state.slideIndex + 1) % state.slides.length;
  renderPresent(); renderSlide();
});
$('#presentClose').addEventListener('click', () => { $('#present').hidden = true; });

$('#copyOutline').addEventListener('click', async () => {
  if (!state.slides.length) return;
  const text = [`# ${state.deckTopic || '未命名主题'}`, '']
    .concat(state.slides.map((slide, index) => {
      const lines = [`## ${String(index + 1).padStart(2, '0')} ${slide.title}`];
      if (slide.lead) lines.push(slide.lead);
      (slide.points || []).forEach(point => lines.push(`- ${point}`));
      if (slide.bars) slide.bars.forEach(bar => lines.push(`- ${bar.label}：${bar.value}`));
      if (slide.quote) lines.push(`> ${slide.quote}`);
      return lines.join('\n');
    }))
    .join('\n\n');
  try {
    await navigator.clipboard.writeText(text);
    toast('大纲已复制', '可直接粘进 Word 或 Notion。');
  } catch {
    toast('复制失败', '浏览器不允许访问剪贴板，请手动选择文本。');
  }
});

$('#exportBtn').addEventListener('click', () => {
  if (typeof exportPptx === 'function') { exportPptx(); return; }
  toast('导出未就绪', '导出模块没有加载成功，刷新页面再试。');
});

document.addEventListener('keydown', event => {
  if (!$('#present').hidden) {
    if (event.key === 'Escape') $('#present').hidden = true;
    if (event.key === 'ArrowRight') $('#presentNext').click();
    if (event.key === 'ArrowLeft') $('#presentPrev').click();
    return;
  }
  if (state.view === 'deck' && state.slides.length && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    if (event.key === 'ArrowRight') { state.slideIndex = Math.min(state.slides.length - 1, state.slideIndex + 1); renderSlide(); }
    if (event.key === 'ArrowLeft') { state.slideIndex = Math.max(0, state.slideIndex - 1); renderSlide(); }
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openPalette();
  }
});

