/* ============================ 风格规范 ============================ */

// 每种视觉风格是一份独立的「风格包」（Markdown），源文件在 prototype/prompts/styles/，
// 由 scripts/sync-static.mjs 发布到 prompts/styles/，前端运行时按 state.deckStyle 取用。
//
// 风格包格式：
//   <!-- canvas: 1280x720 -->   画布尺寸，渲染时等比缩放到 1600×900 预览
//   ```css … ```                基础样式，注入 iframe，模型不需要也不应重复声明
//   ```html … ```               范例页（可多块），作为少样本教模型怎么拼结构
//   其余正文                    组件速查，原样拼进系统提示词

const STYLE_PACK_DIR = 'prompts/styles/';

const STYLE_PACKS = {
  journal: { label: '极简', file: 'journal.md' },
  'academic-blue': { label: '学术蓝', file: 'academic-blue.md' },
  grid: { label: '汇报版', file: 'grid.md' }
};

const DEFAULT_STYLE = 'journal';

// 风格包没加载成功时的兜底样式：保证 iframe 里至少是可读的浅色页面
const EMERGENCY_CSS = `*{margin:0;padding:0;box-sizing:border-box}
.slide{position:relative;width:1600px;height:900px;background:#fff;color:#111;font-family:"PingFang SC","Helvetica Neue",Arial,sans-serif;padding:64px 88px;overflow:hidden}
.slide h1{font-size:48px;line-height:1.25;margin-bottom:24px}
.slide p,.slide li{font-size:24px;line-height:1.6;color:#333}
.slide table{width:100%;border-collapse:collapse;font-size:21px}
.slide th,.slide td{border:1px solid #ddd;padding:10px;text-align:left}
.slide th{background:#f2f4f3}`;

function normalizeStyleId(id) {
  return STYLE_PACKS[id] ? id : DEFAULT_STYLE;
}

function parseStylePack(md, id) {
  const canvasMatch = /<!--\s*canvas:\s*(\d+)\s*[x×]\s*(\d+)\s*-->/i.exec(md);
  const canvas = canvasMatch ? { w: Number(canvasMatch[1]), h: Number(canvasMatch[2]) } : { w: 1600, h: 900 };

  // 只有「## 范例页」小节里的 html 代码块才是少样本；
  // 组件速查里也可能有 html 骨架块，那是说明文档，必须留在 guide 里而不能当成范例喂给模型。
  const [beforeExamples, afterExamples = ''] = md.split(/^[ \t]*##[ \t]*范例页[ \t]*$/m);

  const css = [...beforeExamples.matchAll(/```css\s*\r?\n([\s\S]*?)```/g)].map(match => match[1].trim()).join('\n');
  const examples = afterExamples
    ? [...afterExamples.matchAll(/```html\s*\r?\n([\s\S]*?)```/g)].map(match => match[1].trim())
    : [];
  const guide = beforeExamples
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/```css\s*\r?\n[\s\S]*?```/g, '')
    .replace(/^#+ 基础样式\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return { id, label: STYLE_PACKS[id]?.label || id, canvas, css, examples, guide };
}

// 从当前脚本自己的 src 推出静态资源根目录，而不是猜页面的 baseURI——
// 页面可能直接挂在 /、挂在 /prototype/，或者将来换个路径，只要 js/ 和 prompts/ 仍是同级目录就不受影响。
function scriptAssetRoot() {
  const self = document.currentScript
    || [...document.scripts].reverse().find(s => /\/js\/13-style\.js(\?|$)/.test(s.src));
  if (self?.src) return new URL('../', self.src).href; // js/13-style.js 的上一级目录
  return document.baseURI;
}

function stylePackUrls(file) {
  const root = scriptAssetRoot();
  // 规范文件真实落脚点只有 public/prototype/prompts/ 这一处（sync-static.mjs 写死的），
  // 优先试这个已知必然存在的绝对地址，常见场景一次就命中。
  return [...new Set([
    new URL('/prototype/' + STYLE_PACK_DIR + file, location.origin).href,
    new URL(STYLE_PACK_DIR + file, root).href,
    new URL(STYLE_PACK_DIR + file, document.baseURI).href
  ])];
}

const stylePackPromises = new Map(); // id -> Promise<pack>
const stylePacksReady = new Map();   // id -> pack（同步可用时供渲染读取）

function loadStylePack(styleId = state.deckStyle) {
  const key = normalizeStyleId(styleId);
  if (stylePackPromises.has(key)) return stylePackPromises.get(key);

  const promise = (async () => {
    for (const url of stylePackUrls(STYLE_PACKS[key].file)) {
      try {
        // 不用 force-cache：提示词是要反复调的，强缓存会让人改完 md 却仍拿到旧版
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) {
          console.warn('[style-pack] 加载失败', response.status, url);
          continue;
        }
        const pack = parseStylePack(await response.text(), key);
        if (!pack.css) {
          console.warn('[style-pack] 缺少 css 代码块', url);
          continue;
        }
        stylePacksReady.set(key, pack);
        return pack;
      } catch (error) {
        console.warn('[style-pack] 请求异常', url, error);
      }
    }
    const fallback = {
      id: key,
      label: STYLE_PACKS[key].label,
      canvas: { w: 1600, h: 900 },
      css: EMERGENCY_CSS,
      examples: [],
      guide: '（风格包未能加载：按通用科研汇报排版即可，标题写结论、主体给证据、页脚收起一句话。）'
    };
    stylePacksReady.set(key, fallback);
    return fallback;
  })();

  stylePackPromises.set(key, promise);
  return promise;
}

// 渲染用风格在「生成那一刻」锁定：生成完再点风格按钮，只是改下次生成的风格，
// 不会把已经做好的页面塞进另一套画布（1280 的内容套 960 的画布会溢出）。
let renderStyleId = null;

function setSlideRenderStyle(styleId) {
  renderStyleId = normalizeStyleId(styleId);
}

function activeRenderStyle() {
  return renderStyleId || normalizeStyleId(state.deckStyle);
}

function currentSlidePack() {
  return stylePacksReady.get(activeRenderStyle()) || null;
}

// 粗略识别一页用了哪些组件，用于「前几页已经用过什么」的节奏提示。
// 分批生成时模型看不到整本，只能靠这段上下文避免连续几页撞同一种版式。
const COMPONENT_SIGNS = [
  ['表格', /<table\b/i],
  ['流程条', /class="[^"]*\b(flw|s-flow)\b/i],
  ['时间轴', /class="[^"]*\b(tlx|s-timeline)\b/i],
  ['甘特排期', /class="[^"]*\bgantt\b/i],
  ['分层结构', /class="[^"]*\b(ly|s-layers)\b/i],
  ['矩阵', /class="[^"]*\b(mx|s-matrix)\b/i],
  ['指标卡', /class="[^"]*\b(gq|s-metrics)\b/i],
  ['条形图', /class="[^"]*\bs-bars\b/i],
  ['示意图', /<svg\b/i],
  ['配图', /data-slot=/i],
  ['面板', /class="[^"]*\b(st|panel|card-3|pc)\b/i],
  ['导语条', /class="[^"]*\b(lead|s-lead)\b/i]
];

function detectSlideComponents(html) {
  const raw = String(html || '');
  if (!raw) return '';
  const hits = COMPONENT_SIGNS.filter(([, pattern]) => pattern.test(raw)).map(([label]) => label);
  return hits.length ? hits.join(' + ') : '纯文字';
}

// 系统提示词的正文已经搬到 prompts/slide.md、prompts/revise.md（见 prototype/js/17-skills.js）。
// 这里只剩两件事：取当前风格包，把画布 / 组件速查 / 范例页填进占位符。
// 改话术改 md，改风格改风格包，两者互不牵连。
function stylePackVars(pack) {
  const examples = pack.examples.length
    ? pack.examples.map(html => '```html\n' + html + '\n```').join('\n\n')
    : '（本风格包没有范例页，按上面的组件速查拼结构即可。）';
  return {
    canvas: `${pack.canvas.w}×${pack.canvas.h}`,
    guide: pack.guide,
    examples
  };
}

async function buildSlideSystemPrompt() {
  const [pack, skill] = await Promise.all([loadStylePack(state.deckStyle), loadSkill('slide')]);
  return fillSkillPrompt(skill.prompt, stylePackVars(pack)).trim();
}

// 单页修订：同一套风格包 + 该页在整本里的位置，保证改完仍和其余页像一套
async function buildReviseSystemPrompt(index, total) {
  const [pack, skill] = await Promise.all([loadStylePack(activeRenderStyle()), loadSkill('revise')]);
  return fillSkillPrompt(skill.prompt, { ...stylePackVars(pack), index, total }).trim();
}
