/* ============================ 本地草稿 ============================ */

// 生成过程中随时落盘到 IndexedDB：刷新、崩溃、关掉标签页之后都能原样恢复，并从中断处续跑。
// 与 js/15-workspace.js 的分工：那边是用户主动选文件夹归档的成品，这边是免授权、无感的自动草稿。

const DRAFT_DB = 'promptatlas-draft';
const DRAFT_STORE = 'drafts';
const DRAFT_KEY = 'current';
const DRAFT_VERSION = 1;
const DRAFT_MAX_AGE = 14 * 24 * 3600 * 1000; // 两周以外的草稿不再提示
const DRAFT_DEBOUNCE = 600;

function openDraftDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DRAFT_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(DRAFT_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// 存储后端单独抽出，方便在没有 IndexedDB 的环境里替换成内存实现做验证
const draftStore = {
  async get(key) {
    try {
      const db = await openDraftDb();
      const row = await new Promise(resolve => {
        const req = db.transaction(DRAFT_STORE).objectStore(DRAFT_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      });
      return row;
    } catch (error) {
      console.warn('[draft] 读取失败', error);
      return null;
    }
  },
  async set(key, value) {
    try {
      const db = await openDraftDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE, 'readwrite');
        tx.objectStore(DRAFT_STORE).put(value, key);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch (error) {
      console.warn('[draft] 写入失败', error);
      return false;
    }
  },
  async del(key) {
    try {
      const db = await openDraftDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE, 'readwrite');
        tx.objectStore(DRAFT_STORE).delete(key);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch { return false; }
  }
};

function deckDraftStage(slides = state.slides || [], htmlSlides = state.htmlSlides || []) {
  if (!slides.length) return 'idle';
  if (!htmlSlides.length) return 'outline';
  return htmlSlides.length >= slides.length ? 'complete' : 'partial';
}

function deckDraftSnapshot() {
  const slides = state.slides || [];
  const htmlSlides = state.htmlSlides || [];
  return {
    version: DRAFT_VERSION,
    savedAt: Date.now(),
    stage: deckDraftStage(slides, htmlSlides),
    topic: state.deckTopic || '',
    audience: state.deckAudience || '',
    deckStyle: state.deckStyle || 'journal',
    density: state.density || 'normal',
    deckMode: state.deckMode || 'topic',
    slideIndex: state.slideIndex || 0,
    pages: typeof readPages === 'function' ? readPages() : null,
    slides,
    htmlSlides,
    rawReplies: state.rawReplies || []
  };
}

function deckDraftApply(snapshot) {
  if (!snapshot || !Array.isArray(snapshot.slides) || !snapshot.slides.length) return false;
  state.deckTopic = snapshot.topic || '';
  state.deckAudience = snapshot.audience || '组会汇报';
  state.deckStyle = typeof normalizeStyleId === 'function'
    ? normalizeStyleId(snapshot.deckStyle || 'journal')
    : (snapshot.deckStyle || 'journal');
  state.density = snapshot.density || 'normal';
  state.slides = snapshot.slides.map(slide => ({ ...slide, images: Array.isArray(slide.images) ? slide.images : [] }));
  state.htmlSlides = Array.isArray(snapshot.htmlSlides) ? snapshot.htmlSlides : [];
  state.rawReplies = Array.isArray(snapshot.rawReplies) ? snapshot.rawReplies : [];
  state.slideIndex = Math.min(Math.max(0, snapshot.slideIndex || 0), state.slides.length - 1);
  return true;
}

let draftTimer = null;
let draftInFlight = Promise.resolve(null);
let lastDraftSavedAt = 0;

// immediate=true 用于「每批 HTML 生成完」这类不能丢的时刻；其余走防抖
function deckDraftSave({ immediate = false } = {}) {
  if (draftTimer) { clearTimeout(draftTimer); draftTimer = null; }
  const run = async () => {
    const snapshot = deckDraftSnapshot();
    if (snapshot.stage === 'idle') return null;
    const ok = await draftStore.set(DRAFT_KEY, snapshot);
    if (ok) { lastDraftSavedAt = snapshot.savedAt; syncDraftStatus(snapshot); }
    return snapshot;
  };
  if (immediate) {
    draftInFlight = run();
    return draftInFlight;
  }
  draftTimer = setTimeout(() => { draftTimer = null; draftInFlight = run(); }, DRAFT_DEBOUNCE);
  return null;
}

function deckDraftLoad() {
  return draftStore.get(DRAFT_KEY);
}

async function deckDraftClear() {
  if (draftTimer) { clearTimeout(draftTimer); draftTimer = null; }
  lastDraftSavedAt = 0;
  hideDraftBanner();
  syncDraftStatus(null);
  await draftStore.del(DRAFT_KEY);
}

function syncDraftStatus(snapshot) {
  const el = document.querySelector('#draftStatus');
  if (!el) return;
  if (!snapshot || !lastDraftSavedAt) { el.textContent = ''; el.hidden = true; return; }
  const time = new Date(lastDraftSavedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  const done = (snapshot.htmlSlides || []).length;
  const total = (snapshot.slides || []).length;
  el.textContent = total ? `草稿已保存 ${time} · ${done}/${total} 页` : `草稿已保存 ${time}`;
  el.hidden = false;
}

/* ---------- 恢复横幅 ---------- */

function hideDraftBanner() {
  const el = document.querySelector('#draftBanner');
  if (el) el.hidden = true;
}

function showDraftBanner(draft) {
  const el = document.querySelector('#draftBanner');
  if (!el || !draft?.slides?.length) return;
  const total = draft.slides.length;
  const done = (draft.htmlSlides || []).length;
  const stageText = draft.stage === 'complete'
    ? `HTML 已全部生成（${total} 页）`
    : draft.stage === 'partial'
      ? `HTML 已完成 ${done}/${total} 页，可继续生成剩余页`
      : `大纲已生成（${total} 页）`;
  const when = draft.savedAt
    ? new Date(draft.savedAt).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    : '';

  el.hidden = false;
  el.innerHTML = `
    <div class="draft-banner-body">
      <b>发现未完成的汇报</b>
      <span>${esc(draft.topic || '未命名汇报')}</span>
      <small>${esc(stageText)}${when ? ` · 保存于 ${esc(when)}` : ''}</small>
    </div>
    <div class="draft-banner-actions">
      <button type="button" class="btn ghost small" data-draft-drop>丢弃</button>
      <button type="button" class="btn primary small" data-draft-resume>继续上次</button>
    </div>`;
}

// 把草稿灌回界面：恢复输入框、大纲、已生成的 HTML，并跳到合适的阶段
function applyDraftToUi(draft) {
  if (!deckDraftApply(draft)) return false;
  state.deckMode = 'topic';

  const topicEl = document.querySelector('#deckTopic');
  if (topicEl) topicEl.value = state.deckTopic;
  const audienceEl = document.querySelector('#deckAudience');
  if (audienceEl) audienceEl.value = state.deckAudience;
  const densityEl = document.querySelector('#densitySeg');
  if (densityEl) {
    densityEl.querySelectorAll('button[data-density]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.density === state.density);
    });
  }
  const styleEl = document.querySelector('#deckStyles');
  if (styleEl) {
    styleEl.querySelectorAll('button[data-deck-style]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.deckStyle === state.deckStyle);
    });
  }
  if (draft.pages) {
    const minEl = document.querySelector('#deckPagesMin');
    const maxEl = document.querySelector('#deckPagesMax');
    const autoEl = document.querySelector('#deckPagesAuto');
    if (minEl) minEl.value = String(draft.pages.min);
    if (maxEl) maxEl.value = String(draft.pages.max);
    if (autoEl) autoEl.checked = Boolean(draft.pages.auto);
    if (typeof syncPagesLabel === 'function') syncPagesLabel();
  }

  if (typeof setDeckMode === 'function') setDeckMode('topic');
  if (typeof renderDeck === 'function') renderDeck();

  const stage = deckDraftStage(state.slides, state.htmlSlides);
  if (stage === 'partial' || stage === 'complete') {
    state.deckView = 'slide';
    document.querySelectorAll('#deckViewSeg button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.deckView === 'slide');
    });
    if (typeof renderActiveSlide === 'function') renderActiveSlide();
    if (typeof renderDeckThumbs === 'function') renderDeckThumbs();
  } else {
    state.deckView = 'outline';
    document.querySelectorAll('#deckViewSeg button').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.deckView === 'outline');
    });
  }
  if (typeof syncDeckView === 'function') syncDeckView();
  hideDraftBanner();
  return true;
}

async function bootDraftRestore() {
  const draft = await deckDraftLoad();
  if (!draft || draft.version !== DRAFT_VERSION) return;
  if (!draft.slides?.length) { hideDraftBanner(); return; }
  if (draft.savedAt && Date.now() - draft.savedAt > DRAFT_MAX_AGE) { hideDraftBanner(); return; }
  lastDraftSavedAt = draft.savedAt || 0;
  syncDraftStatus(draft);
  showDraftBanner(draft);
}

document.addEventListener('click', async event => {
  if (event.target.closest('[data-draft-resume]')) {
    const draft = await deckDraftLoad();
    if (draft && applyDraftToUi(draft)) {
      toast('已恢复草稿', draft.stage === 'partial'
        ? `已生成 ${draft.htmlSlides.length}/${draft.slides.length} 页，可点「继续生成」补齐剩余页面。`
        : '大纲已恢复，可继续编辑或生成 HTML。');
    } else {
      toast('恢复失败', '草稿已损坏或已被清理。');
    }
    return;
  }
  if (event.target.closest('[data-draft-drop]')) {
    await deckDraftClear();
    toast('已丢弃草稿', '当前工作台未受影响；下次生成会写入新的草稿。');
  }
});

// 关页面、切到后台时兜底存一次
window.addEventListener('pagehide', () => { deckDraftSave({ immediate: true }); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') deckDraftSave({ immediate: true });
});

// 启动时检查有没有上次没做完的活
if (typeof indexedDB !== 'undefined') {
  bootDraftRestore().catch(error => console.warn('[draft] 启动检查失败', error));
}
