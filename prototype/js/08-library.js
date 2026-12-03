/* ============================ 素材库 ============================ */

const LIBRARY_SEED = [
  { id: 'deck-1', type: 'deck', title: '肿瘤免疫微环境', meta: '12 页 · 组会汇报', favorite: true, deck: { topic: '肿瘤相关巨噬细胞促进血管生成的机制与干预策略', audience: '组会汇报', pages: 12, density: 'normal', style: 'journal' } },
  { id: 'image-1', type: 'image', title: '三角循环科研框架', meta: '期刊插图 · 1536×1024', prompt: '研究工具、研究者与研究对象围绕科研目标形成三角循环，青绿主色', ratio: '1536x1024', style: 'journal' },
  { id: 'image-2', type: 'image', title: '单细胞聚类流程', meta: '机制示意 · 16:9', prompt: '单细胞测序分析流程：质控、聚类、注释、通路富集', ratio: '1536x864', style: 'mechanism' },
  { id: 'deck-2', type: 'deck', title: '开题答辩 · 研究路线', meta: '9 页 · 开题答辩', favorite: true, deck: { topic: '基于空间多组学的肿瘤边界识别与干预窗口研究', audience: '开题答辩', pages: 9, density: 'lean', style: 'dark' } },
  { id: 'image-3', type: 'image', title: '巨噬细胞极化示意', meta: '信息图 · 1:1', prompt: 'M1 与 M2 巨噬细胞极化对比，左促炎右修复，双向箭头', ratio: '1024x1024', style: 'infographic' },
  { id: 'deck-3', type: 'deck', title: '基金申请 · 立项依据', meta: '14 页 · 基金申请', deck: { topic: '靶向 TAM 代谢重编程的联合治疗策略', audience: '基金申请', pages: 14, density: 'rich', style: 'journal' } }
];

state.library = LIBRARY_SEED.map(item => ({
  ...item,
  svg: item.type === 'image' ? makeFigure(item.prompt, item.style, item.ratio, 0) : ''
}));

let libraryFilter = 'all';
let libraryQuery = '';

function renderLibrary() {
  const grid = $('#libraryGrid');
  const query = libraryQuery.trim().toLowerCase();
  const items = state.library.filter(item => {
    if (libraryFilter === 'image' && item.type !== 'image') return false;
    if (libraryFilter === 'deck' && item.type !== 'deck') return false;
    if (libraryFilter === 'favorite' && !state.favorites.has(item.id) && !item.favorite) return false;
    if (!query) return true;
    return `${item.title} ${item.meta} ${item.prompt || ''}`.toLowerCase().includes(query);
  });

  $('#libraryMeta').textContent = `共 ${items.length} 件`;

  if (!items.length) {
    grid.innerHTML = '<div class="lib-empty">没有匹配的素材。换个关键词，或先生成一张图。</div>';
    return;
  }

  grid.innerHTML = items.map(item => {
    const art = item.type === 'image'
      ? (item.src ? `<img src="${item.src}" alt="" />` : item.svg || makeFigure(item.prompt || '', item.style || 'journal', item.ratio || '1536x1024', 0))
      : item.type === 'prompt'
        ? `<div class="prompt-preview"><span>PROMPT</span><p>${esc(item.optimized || '')}</p></div>`
        : renderSlideMarkup(buildDeck(item.deck)[0], 0, buildDeck(item.deck).length);
    const favorite = state.favorites.has(item.id) || item.favorite;
    const badge = item.type === 'image' ? '图片' : item.type === 'prompt' ? 'Prompt' : '幻灯片';
    const format = item.type === 'image' ? 'PNG / SVG' : item.type === 'prompt' ? 'TXT' : 'PPTX';
    return `<article class="lib-card" data-lib="${esc(item.id)}">
      <div class="lib-art">${art}<span class="lib-badge">${badge}</span></div>
      <div class="lib-body">
        <b>${esc(item.title)}</b>
        <small>${esc(item.meta)}</small>
        <div class="lib-foot">
          <span>${format}</span>
          <button type="button" data-fav="${esc(item.id)}" aria-label="收藏">${favorite ? '♥' : '♡'}</button>
        </div>
      </div>
    </article>`;
  }).join('');

  $$('[data-fav]', grid).forEach(button => {
    button.addEventListener('click', event => {
      event.stopPropagation();
      const id = button.dataset.fav;
      if (state.favorites.has(id)) state.favorites.delete(id);
      else state.favorites.add(id);
      const on = state.favorites.has(id);
      button.textContent = on ? '♥' : '♡';
      toast(on ? '已收藏' : '已取消收藏', '');
      if (libraryFilter === 'favorite') renderLibrary();
    });
  });

  $$('[data-lib]', grid).forEach(card => {
    card.addEventListener('click', () => openLibraryItem(card.dataset.lib));
  });
}

function openLibraryItem(id) {
  const item = state.library.find(entry => entry.id === id);
  if (!item) return;
  if (item.type === 'prompt') {
    go('optimizer');
    $('#rawPrompt').value = item.raw || item.title;
    updateRawCount();
    renderOptimizer(item.optimized || '', item.score || 80, [
      { label: '结构', value: 92 }, { label: '术语', value: 88 }, { label: '排版', value: 86 }, { label: '配色', value: 84 }
    ]);
    return;
  }
  if (item.type === 'image') {
    go('image');
    $('#imagePrompt').value = item.prompt || item.title;
    updatePromptCount();
    state.ratio = item.ratio || '1536x1024';
    $$('#ratioSeg button').forEach(btn => btn.classList.toggle('active', btn.dataset.ratio === state.ratio));
    renderResults([{ svg: item.svg, src: item.src, live: Boolean(item.src), ratio: state.ratio, styleName: STYLE_NAMES[item.style] || '期刊插图' }]);
  } else {
    go('deck');
    state.slides = buildDeck(item.deck);
    state.deckTopic = item.deck.topic;
    state.deckAudience = item.deck.audience;
    state.slideIndex = 0;
    state.deckStyle = item.deck.style;
    $('#deckTopic').value = item.deck.topic;
    $('#deckPages').value = item.deck.pages;
    $('#pagesValue').textContent = item.deck.pages;
    $('#deckAudience').value = item.deck.audience;
    $$('#deckStyles button').forEach(btn => btn.classList.toggle('active', btn.dataset.deckStyle === item.deck.style));
    renderDeck();
    $('#deckStatus').classList.add('live');
    $('#deckStatus span').textContent = `${state.slides.length} 页 · 已载入`;
  }
}

$('#libraryFilters').addEventListener('click', event => {
  const btn = event.target.closest('button[data-filter]');
  if (!btn) return;
  libraryFilter = btn.dataset.filter;
  $$('#libraryFilters button').forEach(item => item.classList.toggle('active', item === btn));
  renderLibrary();
});

$('#librarySearch').addEventListener('input', event => {
  libraryQuery = event.target.value;
  renderLibrary();
});

/* ============================ 最近产出 ============================ */

const RECENTS = [
  { id: 'deck-1', type: 'deck', title: '肿瘤免疫微环境', desc: '肿瘤相关巨噬细胞促进血管生成', model: 'GPT Image', time: '刚刚' },
  { id: 'image-1', type: 'image', title: '三角循环科研框架', desc: '科研论文绘图 · 青绿主色', model: 'GPT Image', time: '2 小时前' },
  { id: 'deck-2', type: 'deck', title: '开题答辩 · 研究路线', desc: '9 页 · 深色学术', model: '—', time: '昨天' },
  { id: 'image-2', type: 'image', title: '单细胞聚类流程', desc: '机制示意 · 16:9', model: 'Flux Pro', time: '3 天前' }
];

function renderRecent() {
  $('#recentTable').innerHTML = RECENTS.map(item => `
    <button type="button" class="recent-item" data-recent="${item.id}">
      <span class="recent-name">
        <i class="${item.type === 'deck' ? 'deck' : ''}">${item.type === 'deck' ? '▭' : '▤'}</i>
        <span><b>${esc(item.title)}</b><small>${esc(item.desc)}</small></span>
      </span>
      <span class="recent-type">${item.type === 'deck' ? '幻灯片' : '图片'}</span>
      <span class="recent-model">${esc(item.model)}</span>
      <span class="recent-time">${esc(item.time)}</span>
      <span class="recent-go">›</span>
    </button>`).join('');

  $$('#recentTable [data-recent]').forEach(button => {
    button.addEventListener('click', () => openLibraryItem(button.dataset.recent));
  });

  $$('[data-open-recent]').forEach(button => {
    button.addEventListener('click', () => openLibraryItem(button.dataset.openRecent));
  });
}

$$('[data-preview]').forEach(holder => {
  if (holder.dataset.preview === 'image') {
    holder.innerHTML = makeFigure('研究工具、研究者与研究对象围绕科研目标形成三角循环，青绿主色', 'journal', '1536x1024', 0);
  } else {
    holder.innerHTML = `<span class="preview-stack">${Array.from({ length: 3 }, () => '<span class="mini-deck"><i></i><i></i><i></i><i></i></span>').join('')}</span>`;
  }
});


/* ---------- 选图弹层（幻灯片配图用） ---------- */

function libraryImageSrc(item) {
  if (item.src) return item.src;
  if (item.svg) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(item.svg);
  if (item.prompt) {
    const svg = makeFigure(item.prompt, item.style || 'journal', item.ratio || '1536x1024', 0);
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  return '';
}

function pickerClose() {
  const dialog = $('#imagePicker');
  if (!dialog) return;
  if (typeof dialog.close === 'function' && dialog.open) dialog.close();
  else dialog.removeAttribute('open');
}

function openImagePicker() {
  const dialog = $('#imagePicker');
  const grid = $('#imagePickerGrid');
  if (!dialog || !grid) return;

  const items = (state.library || []).filter(item => item.type === 'image');
  grid.innerHTML = items.length
    ? items.map(item => {
        const src = libraryImageSrc(item);
        return `<button type="button" class="picker-item" data-pick-image="${esc(item.id)}">
          <img src="${esc(src)}" alt="" />
          <span>${esc(item.title || '未命名图片')}</span>
          <small>${esc(item.meta || '')}</small>
        </button>`;
      }).join('')
    : '<div class="lib-empty">素材库里还没有图片。先到「图片生成」做一张，或直接用「＋ 配图」上传。</div>';

  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

// 弹层里的关闭与选图（document 级委托，弹层重建也不失效）
document.addEventListener('click', event => {
  if (event.target.closest('[data-picker-close]')) { pickerClose(); return; }

  const pick = event.target.closest('[data-pick-image]');
  if (!pick) return;
  const item = (state.library || []).find(entry => entry.id === pick.dataset.pickImage);
  const src = item ? libraryImageSrc(item) : '';
  if (!src) return;

  if (addSlideImage(imageTargetSlide, { name: item.title || '素材图', src })) {
    renderDeck();
    deckDraftSave();
    toast('已加入配图', `第 ${imageTargetSlide + 1} 页已加入「${item.title || '素材图'}」。`);
  }
  pickerClose();
});
