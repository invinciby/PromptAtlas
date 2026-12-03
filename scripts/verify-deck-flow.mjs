// 验证幻灯片产线的关键逻辑：配图占位注入、续跑分批、草稿往返、节奏上下文。
// 用法：node scripts/verify-deck-flow.mjs
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const read = name => readFileSync(join(root, 'prototype', 'js', name), 'utf8');

const noop = () => {};
const fakeEl = () => new Proxy({
  value: '', textContent: '', innerHTML: '', hidden: false, disabled: false, open: false,
  classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  style: {}, dataset: {}, addEventListener: noop, click: noop,
  querySelector: () => fakeEl(), querySelectorAll: () => [], setAttribute: noop, removeAttribute: noop
}, { get: (t, k) => (k in t ? t[k] : noop), set: (t, k, v) => { t[k] = v; return true; } });

const sandbox = {
  console,
  URL,
  setTimeout, clearTimeout,
  setInterval: () => 0, clearInterval: () => {}, requestAnimationFrame: () => 0,
  atob: value => Buffer.from(value, 'base64').toString('binary'),
  indexedDB: undefined, // 用内存后端替换，避免依赖真实 IndexedDB
  state: { deckStyle: 'academic-blue', slides: [], htmlSlides: [], slideIndex: 0, library: [] },
  location: { origin: 'http://test.local', baseURI: 'http://test.local/prototype/index.html' },
  document: {
    currentScript: { src: 'http://test.local/prototype/js/13-style.js' },
    scripts: [], baseURI: 'http://test.local/prototype/index.html',
    querySelector: () => fakeEl(),
    querySelectorAll: () => [],
    addEventListener: noop,
    visibilityState: 'visible'
  },
  window: { addEventListener: noop },
  $: fakeEl,
  $$: () => [],
  esc: value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  toast: (title, body) => { sandbox.__lastToast = `${title}: ${body || ''}`; },
  showProgress: noop, hideProgress: noop, setProgressLabel: noop,
  saveTaskRun: async () => null,
  renderDeckThumbs: noop, syncDeckView: noop, fillHtmlEditor: noop, fitHtmlFrame: noop,
  renderHtmlSlide: noop, syncReviseUndo: noop, renderActiveSlide: noop,
  resolveTask: () => ({ name: 'test', model: 'test', baseUrl: 'http://x', apiKey: 'k', type: 'openai' }),
  fetch: async (url, options = {}) => {
    // 模型调用用的是相对路径 '/api/model-proxy'，只有静态资源才是绝对地址
    const path = /^https?:/i.test(url) ? new URL(url).pathname : url;
    // 模型调用：给一个可配的假回复，用来验证单页修订的完整回路
    if (path === '/api/model-proxy') {
      return {
        ok: true, status: 200,
        json: async () => ({ choices: [{ message: { content: sandbox.__reply || '' } }] })
      };
    }
    const file = path.replace(/^\/prototype\//, '/');
    try {
      return { ok: true, status: 200, text: async () => readFileSync(join(root, 'public/prototype', file), 'utf8') };
    } catch {
      return { ok: false, status: 404, text: async () => '' };
    }
  }
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const name of ['01-core.js', '03-deck-content.js', '13-style.js', '17-skills.js', '14-htmlgen.js', '18-pptx.js', '16-draft.js']) {
  vm.runInContext(read(name), sandbox, { filename: name });
}

const probe = `
globalThis.__t = (async () => {
  const out = {};

  /* ---- 1. 配图 prompt ---- */
  const slide = {
    title: '测试页', kind: 'bullets', points: ['甲', '乙'],
    images: [
      { id: 'img1', name: 'a.png', src: 'data:image/png;base64,AAAA', position: 'right', caption: '产率对比表' },
      { id: 'img2', name: 'b.png', src: 'data:image/png;base64,BBBB', position: 'figure', caption: '' }
    ]
  };
  const block = buildImagePromptBlock(slide);
  out.promptHasRight = block.includes('右侧');
  out.promptHasFigure = block.includes('大图');
  out.promptHasCaption = block.includes('产率对比表');
  out.promptAsksCaption = block.includes('自行写图注');
  out.promptNoBase64 = !block.includes('base64');

  /* ---- 2. 注入：真实 slot 填充 ---- */
  const html = '<section class="slide"><div class="body"><figure data-slot="img1"><img alt="x"><figcaption>模型写的图注</figcaption></figure></div></section>';
  const filled = injectSlideImages(html, slide);
  out.fillHasSrc1 = filled.includes('src="data:image/png;base64,AAAA"');
  // 用户填了图注就以用户为准，模型自己写的要被覆盖掉
  out.fillUserCaptionWins = filled.includes('产率对比表') && !filled.includes('模型写的图注');
  out.fillAddsMissing2 = filled.includes('data:image/png;base64,BBBB');
  out.fillOneFigureEach = (filled.match(/<figure\\b/g) || []).length === 2;

  /* ---- 3. 注入：编造的 slot 被清掉 ---- */
  const fake = '<section class="slide"><figure data-slot="nope"><img></figure></section>';
  const cleaned = injectSlideImages(fake, { images: [] });
  out.fakeSlotRemoved = !cleaned.includes('nope');

  /* ---- 4. 用户图注回填（模型没写图注时） ---- */
  const noCap = '<section class="slide"><figure data-slot="img1"><img alt="x"></figure></section>';
  const capFilled = injectSlideImages(noCap, { images: [slide.images[0]] });
  out.userCaptionInjected = capFilled.includes('产率对比表');

  /* ---- 5. dataUrlToBytes ---- */
  const bytes = dataUrlToBytes('data:image/jpeg;base64,QUJD');
  out.bytesExt = bytes?.ext;
  out.bytesLen = bytes?.data?.length;
  out.bytesNull = dataUrlToBytes('http://x/a.png') === null;

  /* ---- 6. 组件识别 ---- */
  out.detectTable = detectSlideComponents('<table class="tb"></table>') === '表格';
  out.detectPanels = detectSlideComponents('<div class="st"></div>').includes('面板');
  out.detectSlot = detectSlideComponents('<figure data-slot="a"></figure>').includes('配图');

  /* ---- 7. 草稿往返 ---- */
  const mem = new Map();
  draftStore.get = async k => mem.get(k) ?? null;
  draftStore.set = async (k, v) => { mem.set(k, JSON.parse(JSON.stringify(v))); return true; };
  draftStore.del = async k => { mem.delete(k); return true; };

  state.deckTopic = '测试汇报';
  state.deckAudience = '组会汇报';
  state.deckStyle = 'grid';
  state.slideIndex = 2;
  state.slides = [slide, { title: '第二页', images: [] }, { title: '第三页', images: [] }];
  state.htmlSlides = [{ title: '测试页', html }];
  state.rawReplies = ['reply-1'];

  const saved = await deckDraftSave({ immediate: true });
  out.saveStage = saved?.stage;
  out.saveStored = mem.has('current');

  // 模拟「刷新」：清空内存状态后再读回
  state.slides = []; state.htmlSlides = []; state.deckTopic = ''; state.slideIndex = 0;
  const loaded = await deckDraftLoad();
  const applied = deckDraftApply(loaded);
  out.restoreOk = applied;
  out.restoreTopic = state.deckTopic;
  out.restorePages = state.slides.length;
  out.restoreStyle = state.deckStyle;
  out.restoreHtml = state.htmlSlides.length;
  out.restoreImages = state.slides[0].images.length;
  out.restoreRaw = state.rawReplies[0];

  /* ---- 8. 续跑分批 ---- */
  out.partialStage = deckDraftStage(state.slides, state.htmlSlides) === 'partial';
  state.htmlSlides = state.slides.map((s, i) => ({ title: s.title, html: '<section class="slide"></section>' }));
  out.completeStage = deckDraftStage(state.slides, state.htmlSlides) === 'complete';
  state.htmlSlides = [];
  out.outlineStage = deckDraftStage(state.slides, state.htmlSlides) === 'outline';
  out.idleStage = deckDraftStage([], []) === 'idle';

  /* ---- 9. 节奏上下文进 prompt ---- */
  // 第 1 页已生成（用了表格），本次要生成的是第 2 页——即带两张配图的那页
  state.htmlSlides = [{ title: 'a', html: '<table class="tb"></table>' }];
  const text = buildOutlineText([state.slides[0]], 1, state.slides.length);
  out.rhythmHasTable = text.includes('表格');
  out.rhythmAsksVariety = text.includes('不要和上面重复');
  out.rhythmHasImages = text.includes('第 2 页配图') && text.includes('右侧');

  /* ---- 10. 提示词 skill：解析、占位符、拼装 ---- */
  const slideSkill = await loadSkill('slide');
  out.skillHasFormRules = slideSkill.prompt.includes('每页先判断信息形态');
  out.skillStripsDoc = !slideSkill.prompt.includes('## 校验');
  out.skillMetaName = slideSkill.meta.name;
  out.fillPlaceholder = fillSkillPrompt('{{canvas}}/{{missing}}', { canvas: '1600×900' }) === '1600×900/';

  state.deckStyle = 'grid';
  const sysPrompt = await buildSlideSystemPrompt();
  out.systemHasCanvas = sysPrompt.includes('960×540');
  out.systemHasExamples = sysPrompt.includes('class="slide"');
  out.systemNoPlaceholder = !/\\{\\{/.test(sysPrompt);

  /* ---- 11. 单页修订：提示词组装 + 端到端替换 + 撤销 ---- */
  state.deckTopic = '测试汇报';
  state.deckAudience = '组会';
  state.slides = [{ title: '第一页', kind: 'bullets', points: ['甲'], images: [] }];
  state.htmlSlides = [{ title: '第一页', html: '<section class="slide"><h1>原标题</h1></section>' }];
  state.slideIndex = 0;

  const revisePrompt = buildReviseUserPrompt(0, '标题改短');
  out.revisePromptHasIndex = revisePrompt.includes('第 1 页 / 共 1 页');
  out.revisePromptHasInstruction = revisePrompt.includes('标题改短');
  out.revisePromptHasHtml = revisePrompt.includes('原标题');

  const FENCE = String.fromCharCode(96).repeat(3);
  out.extractFenced = extractSlideSection('好的：\\n' + FENCE + 'html\\n<section class="slide"><p>x</p></section>\\n' + FENCE)
    === '<section class="slide"><p>x</p></section>';
  out.extractEmpty = extractSlideSection('抱歉我做不到') === '';

  globalThis.__reply = FENCE + 'html\\n<section class="slide"><h1>新标题</h1><p>正文</p></section>\\n' + FENCE;
  // 01-core.js 里的真实 resolveTask 会因为没有连接配置而返回 undefined，测试里直接给一个任务
  globalThis.resolveTask = function () { return { name: 'test', model: 'test-model', baseUrl: 'http://x', apiKey: 'k', type: 'openai' }; };
  globalThis.toast = function (title, body) { globalThis.__lastToast = String(title) + '｜' + String(body || ''); };
  let revised = null, reviseErr = '';
  try { revised = await reviseSlide(0, '标题改短'); } catch (e) { reviseErr = e.message; }
  out.reviseErr = reviseErr;
  out.reviseToastOk = String(globalThis.__lastToast || '').includes('已改好这一页');
  out.reviseApplied = revised === true;
  out.reviseHtmlSwapped = state.htmlSlides[0].html.includes('新标题');
  out.reviseHasUndo = canUndoSlide(0) === true;

  undoSlideRevise(0);
  out.reviseUndoRestores = state.htmlSlides[0].html.includes('原标题');

  // 模型返回无效内容时，页面必须保持原样
  globalThis.__reply = '我不太确定你想改什么。';
  const bad = await reviseSlide(0, '随便改改');
  out.reviseRejectsBad = bad === false && state.htmlSlides[0].html.includes('原标题');

  /* ---- 12. PPTX 导出的纯函数（布局测量要靠浏览器，这里只测换算与清洗） ---- */
  out.colorRgb = cssColorToHex('rgb(12, 138, 114)') === '0C8A72';
  out.colorAlphaZero = cssColorToHex('rgba(0, 0, 0, 0)') === null;
  out.colorBlend = cssColorToHex('rgba(255, 255, 255, 0.5)') === 'FFFFFF';
  out.colorInvalid = cssColorToHex('transparent') === null;
  out.ptFromPx = pxToPt(25) === 15;
  out.inFromPx = Math.abs(pxToIn(1600) - 13.333) < 0.001;
  out.trimDropsBlank = trimRuns([{ text: '  ', options: {} }, { text: ' 结论 ', options: {} }])
    .map(r => r.text).join('|') === '结论';
  out.borderSides = typeof borderOf === 'function';

  return out;
})();
`;

vm.runInContext(probe, sandbox, { filename: 'probe.js' });

const result = await sandbox.__t;
const expectations = {
  promptHasRight: true, promptHasFigure: true, promptHasCaption: true, promptAsksCaption: true,
  promptNoBase64: true,
  fillHasSrc1: true, fillUserCaptionWins: true, fillAddsMissing2: true, fillOneFigureEach: true,
  fakeSlotRemoved: true, userCaptionInjected: true,
  bytesExt: 'jpg', bytesLen: 3, bytesNull: true,
  detectTable: true, detectPanels: true, detectSlot: true,
  saveStage: 'partial', saveStored: true,
  restoreOk: true, restoreTopic: '测试汇报', restorePages: 3, restoreStyle: 'grid',
  restoreHtml: 1, restoreImages: 2, restoreRaw: 'reply-1',
  partialStage: true, completeStage: true, outlineStage: true, idleStage: true,
  rhythmHasTable: true, rhythmAsksVariety: true, rhythmHasImages: true,
  reviseToastOk: true, reviseErr: '',
  colorRgb: true, colorAlphaZero: true, colorBlend: true, colorInvalid: true,
  ptFromPx: true, inFromPx: true, trimDropsBlank: true, borderSides: true,
  skillHasFormRules: true, skillStripsDoc: true, skillMetaName: 'deck-slide',
  fillPlaceholder: true,
  revisePromptHasIndex: true, revisePromptHasInstruction: true, revisePromptHasHtml: true,
  extractFenced: true, extractEmpty: true,
  reviseApplied: true, reviseHtmlSwapped: true, reviseHasUndo: true,
  reviseUndoRestores: true, reviseRejectsBad: true
};

let failed = 0;
for (const [key, want] of Object.entries(expectations)) {
  const got = result[key];
  const ok = got === want;
  if (!ok) { failed += 1; console.error(`✗ ${key}: 期望 ${JSON.stringify(want)}，实际 ${JSON.stringify(got)}`); }
}

if (failed) {
  console.error(`\n${failed} 项未通过`);
  process.exit(1);
}
console.log(`✓ 全部 ${Object.keys(expectations).length} 项通过：配图注入、编造 slot 清除、续跑阶段判定、草稿往返`);
