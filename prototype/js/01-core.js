/* ============================================================
   PromptAtlas 创作台 — 交互层
   两条产线：图片生成 / 幻灯片生成
   前端可直接运行；连接模型后图片走真实接口，未连接时用程序化示意图
   ============================================================ */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const VIEW_TITLES = { studio: '创作台', image: '图片生成', deck: '幻灯片生成', color: '配色推荐', optimizer: 'Prompt 优化', library: '素材库' };

// 单页配图：用户在大纲页给某一页挂的图，位置决定它在版式里的区域
const SLIDE_IMAGE_LIMIT = 2;

const IMAGE_POSITIONS = {
  left: { label: '左侧', hint: '图在左、文字在右，图宽约占主体 40%' },
  right: { label: '右侧', hint: '文字在左、图在右，图宽约占主体 40%' },
  top: { label: '上方', hint: '图在上、文字在下，图高约占主体 45%' },
  bottom: { label: '下方', hint: '文字在上、图在下，图高约占主体 45%' },
  figure: { label: '大图', hint: '以图为主体尽量放大，旁边或下方留一小块说明区' }
};

const state = {
  view: 'studio',
  quickMode: 'image',
  style: 'journal',
  ratio: '1536x1024',
  count: 2,
  canvas: 'grid',
  deckView: 'slide',
  deckStyle: 'journal',
  density: 'normal',
  slides: [],
  slideIndex: 0,
  deckTopic: '',
  deckAudience: '组会汇报',
  history: [],
  library: [],
  favorites: new Set()
};

/* ============================ 配置 ============================ */

const CONFIG_KEY = 'promptatlas-config';
const TASK_LABELS = { outline: '生成大纲', html: '生成 HTML', optimizer: 'Prompt 优化', image: '生成图片' };

// 兼容旧版单服务配置：{ baseUrl, apiKey, provider, textModel, imageModel }
function migrateConfig(raw) {
  if (!raw) return null;
  if (Array.isArray(raw.providers)) return raw;
  if (!raw.baseUrl || !raw.apiKey) return null;
  const id = 'p1';
  return {
    version: 2,
    providers: [{ id, name: raw.name || '默认服务', type: raw.provider || 'openai', baseUrl: raw.baseUrl, apiKey: raw.apiKey }],
    tasks: {
      outline: { providerId: id, model: raw.textModel || 'gpt-5' },
      html: { providerId: id, model: raw.textModel || 'gpt-5' },
      optimizer: { providerId: id, model: raw.textModel || 'gpt-5' },
      image: { providerId: id, model: raw.imageModel || 'gpt-image-1' }
    }
  };
}

function getConfig() {
  try { return migrateConfig(JSON.parse(localStorage.getItem(CONFIG_KEY) || 'null')); }
  catch { return null; }
}

function setConfig(config) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  refreshConnectionUI();
}

function getProvider(providerId) {
  return getConfig()?.providers?.find(item => item.id === providerId) || null;
}

// 按任务取模型配置；没配置或服务被删就返回 null
function resolveTask(task) {
  const config = getConfig();
  const assignment = config?.tasks?.[task];
  if (!assignment) return null;
  const provider = config.providers.find(item => item.id === assignment.providerId);
  if (!provider || !provider.baseUrl || !provider.apiKey) return null;
  return {
    providerId: provider.id,
    name: provider.name,
    type: provider.type || 'openai',
    baseUrl: provider.baseUrl,
    apiKey: provider.apiKey,
    model: assignment.model || ''
  };
}

function isConnected() {
  return (getConfig()?.providers || []).some(item => item.baseUrl && item.apiKey);
}

function refreshConnectionUI() {
  const config = getConfig();
  const live = isConnected();
  const count = config?.providers?.length || 0;
  const label = live ? `已连接 ${count} 个服务` : '未连接模型';
  const detail = live
    ? `${TASK_LABELS.html}：${config?.tasks?.html?.model || '未指定'} · 密钥仅存本机`
    : '连接 OpenAI 兼容接口后可直接出图；不连接也能用示意图预览排版。';

  $('#connLabel').textContent = label;
  $('#connDetail').textContent = detail;
  $('#connPulse').className = `pulse${live ? ' live' : ''}`;
  $('#connDot').className = `dot${live ? ' live' : ''}`;
  const status = $('#imageStatus');
  status.classList.toggle('live', live);
  $('#imageStatus span').textContent = live ? '已连接模型' : '未连接模型';
  if (!live) status.classList.remove('busy');
}

/* ============================ 进度条 ============================ */

let progressTimer = null;
let progressValue = 0;

function showProgress(label = '生成中…') {
  clearInterval(progressTimer);
  progressValue = 8;
  const box = $('#genProgress');
  if (!box) return;
  box.hidden = false;
  box.classList.add('active');
  paintProgress(label);
  progressTimer = setInterval(() => {
    // 没有真实进度事件，向 92% 缓动，结束时再跳到 100%
    progressValue += Math.max(0.6, (92 - progressValue) * 0.08);
    if (progressValue > 92) progressValue = 92;
    paintProgress(label);
  }, 350);
}

function paintProgress(label) {
  const bar = $('#genProgressBar');
  const pct = $('#genProgressPct');
  const text = $('#genProgressLabel');
  if (bar) bar.style.width = `${progressValue.toFixed(1)}%`;
  if (pct) pct.textContent = `${Math.round(progressValue)}%`;
  if (text && label) text.textContent = label;
}

function setProgressLabel(label) {
  const text = $('#genProgressLabel');
  if (text) text.textContent = label;
}

function hideProgress() {
  clearInterval(progressTimer);
  progressTimer = null;
  progressValue = 100;
  paintProgress();
  const box = $('#genProgress');
  if (!box) return;
  setTimeout(() => {
    box.hidden = true;
    box.classList.remove('active');
    if ($('#genProgressBar')) $('#genProgressBar').style.width = '0%';
  }, 450);
}

/* ============================ 提示条 ============================ */

let toastTimer;
function toast(title, body = '') {
  const el = $('#toast');
  $('#toastTitle').textContent = title;
  $('#toastBody').textContent = body;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 4200);
}

