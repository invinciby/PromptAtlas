/* ============================ 导出可编辑 PPTX ============================ */

// 思路：把每一页 HTML 渲染进一个「同源但不跑脚本」的 iframe，测量每个元素在
// 1600×900 画布上的真实盒子，再把盒子翻译成 PPTX 的文本框 / 形状 / 图片。
// 文字永远是文字（能点进去改），色块和边框是形状，<img> 是图片，
// 内联 <svg> 因为 PPTX 没有对应的矢量表示，按原尺寸栅格化后贴成图片。
//
// 坐标换算：浏览器画布 1600×900px → PPTX 13.333×7.5in，1px = 1/120 in；
// 字号 1600px 宽 = 960pt，1px = 0.6pt。

const PPTX_LIB = 'vendor/pptxgen.bundle.js';
const PX_TO_IN = 13.333 / 1600;
const PX_TO_PT = 0.6;
const SLIDE_W_IN = 13.333;
const SLIDE_H_IN = 7.5;
const SVG_RASTER_SCALE = 2.5;

let pptxLibPromise = null;

// 必须走 public/vendor/ 这个静态路径，不能从 js/ 目录取：
// dev server 会把 js/ 当工程源码做 CJS→ESM 转换，UMD 包会被改成带 import 的模块，
// 作为普通 <script> 加载直接语法报错。public/ 下的文件是原样返回的。
function pptxLibUrl() {
  return new URL('/' + PPTX_LIB, location.origin).href;
}

function ensurePptxLib() {
  if (window.PptxGenJS) return Promise.resolve(window.PptxGenJS);
  if (pptxLibPromise) return pptxLibPromise;
  pptxLibPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = pptxLibUrl();
    script.async = true;
    script.onload = () => window.PptxGenJS
      ? resolve(window.PptxGenJS)
      : reject(new Error('PPTX 库加载完成但没有导出 PptxGenJS'));
    script.onerror = () => reject(new Error('PPTX 库加载失败，检查 prototype/js/vendor/pptxgen.bundle.js 是否存在'));
    document.head.appendChild(script);
  });
  return pptxLibPromise;
}

/* ---------- 颜色与单位 ---------- */

// rgb()/rgba() → 6 位十六进制。半透明按白底混合，接近幻灯片的实际观感。
function cssColorToHex(value) {
  const raw = String(value || '').trim();
  const match = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/i.exec(raw);
  if (!match) return null;
  const alpha = match[4] === undefined ? 1 : Number(match[4]);
  if (!(alpha > 0.02)) return null;
  const blend = c => Math.round(Number(c) * alpha + 255 * (1 - alpha));
  return [blend(match[1]), blend(match[2]), blend(match[3])]
    .map(n => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

function pxToIn(px) { return Number(px || 0) * PX_TO_IN; }
function pxToPt(px) { return Math.round(Number(px || 0) * PX_TO_PT * 10) / 10; }

/* ---------- 测量：在沙箱 iframe 里渲染 ---------- */

// allow-same-origin 让我们能读布局，没有 allow-scripts 所以页面里的脚本依然不执行。
// 内容已经过 sanitizeSlideHtml 清理，两重保险。
function measureSlide(html) {
  return new Promise((resolve, reject) => {
    const frame = document.createElement('iframe');
    frame.setAttribute('sandbox', 'allow-same-origin');
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1600px;height:900px;border:0;visibility:hidden;';
    const timer = setTimeout(() => { cleanup(); reject(new Error('页面渲染超时')); }, 12000);

    function cleanup() {
      clearTimeout(timer);
      frame.remove();
    }

    frame.onload = () => {
      // 等图片解码完，否则图片盒子按 0 算
      const doc = frame.contentDocument;
      if (!doc) { cleanup(); reject(new Error('无法读取页面内容')); return; }
      const waits = [...doc.images]
        .filter(img => img.decode)
        .map(img => img.decode().catch(() => {}));
      Promise.all(waits)
        .then(() => setTimeout(() => resolve({ doc, frame, cleanup }), 60))
        .catch(() => resolve({ doc, frame, cleanup }));
    };
    frame.onerror = () => { cleanup(); reject(new Error('页面渲染失败')); };
    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}

/* ---------- 拆元素 ---------- */

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'HEAD', 'TITLE', 'META', 'LINK']);
const INLINE_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'SPAN', 'BR', 'SUB', 'SUP', 'U', 'SMALL', 'CODE', 'MARK', 'A', 'FONT']);

const isInlineTag = el => INLINE_TAGS.has(String(el.tagName || '').toUpperCase());

// 直接子节点里有块级元素 → 这一层是容器，文字要下钻到子元素去取
function hasBlockChild(el) {
  return [...el.children].some(child => !isInlineTag(child) && child.tagName !== 'BR');
}

function boxOf(el, win) {
  const rect = el.getBoundingClientRect();
  const scaleX = 1600 / Math.max(1, win.innerWidth);
  const scaleY = 900 / Math.max(1, win.innerHeight);
  return {
    x: pxToIn(rect.left * scaleX),
    y: pxToIn(rect.top * scaleY),
    w: pxToIn(rect.width * scaleX),
    h: pxToIn(rect.height * scaleY)
  };
}

function verticalAlignOf(cs) {
  const va = String(cs.verticalAlign || '');
  if (va === 'middle') return 'middle';
  if (va === 'bottom') return 'bottom';
  if (/(flex|grid)/.test(cs.display)) {
    const items = cs.alignItems || '';
    if (items === 'center') return 'middle';
    if (items === 'flex-end' || items === 'end') return 'bottom';
  }
  if (cs.display === 'table-cell' && va === 'middle') return 'middle';
  return 'top';
}

function alignOf(cs) {
  const a = String(cs.textAlign || '');
  if (a === 'center' || a === 'right' || a === 'justify') return a;
  if (a === 'start' || a === 'left' || a === '-webkit-auto') return 'left';
  // 居中的卡片文字常靠 flex/grid 居中，text-align 仍是 start
  if (/(flex|grid)/.test(cs.display) && /center/.test(cs.justifyItems || cs.justifyContent || '')) return 'center';
  return 'left';
}

/* ---------- 文本 run 收集 ---------- */

function pushRun(runs, text, styleEl, win) {
  const cs = win.getComputedStyle(styleEl);
  const options = {
    bold: Number(cs.fontWeight) >= 600,
    italic: cs.fontStyle === 'italic',
    color: cssColorToHex(cs.color) || '000000'
  };
  const last = runs[runs.length - 1];
  if (last
    && last.options.bold === options.bold
    && last.options.italic === options.italic
    && last.options.color === options.color) {
    last.text += text;
    return;
  }
  runs.push({ text, options });
}

function collectRuns(el, win, runs = [], styleEl = el) {
  for (const node of el.childNodes) {
    if (node.nodeType === 3) {
      const text = node.textContent.replace(/\s+/g, ' ');
      if (!text.trim()) continue;
      pushRun(runs, text, styleEl, win);
    } else if (node.nodeType === 1) {
      const tag = String(node.tagName || '').toUpperCase();
      if (tag === 'BR') { pushRun(runs, '\n', styleEl, win); continue; }
      if (isInlineTag(node)) collectRuns(node, win, runs, node);
    }
  }
  return runs;
}

// 去掉整段首尾空白，但保留 run 内部的相对样式
function trimRuns(runs) {
  const list = runs.filter(run => run.text.length);
  if (!list.length) return list;
  // 首尾空白可能落在不同的 run 上（纯空白的 run 夹在中间），要跨 run 吃干净
  let head = 0;
  while (head < list.length && !list[head].text.trim()) head++;
  if (head >= list.length) return [];
  let tail = list.length - 1;
  while (tail >= 0 && !list[tail].text.trim()) tail--;
  list[head].text = list[head].text.replace(/^\s+/, '');
  list[tail].text = list[tail].text.replace(/\s+$/, '');
  return list.slice(head, tail + 1).filter(run => run.text.length);
}

/* ---------- 形状 ---------- */

const SIDES = ['Top', 'Right', 'Bottom', 'Left'];

function borderOf(cs) {
  return SIDES.map(side => {
    const width = parseFloat(cs[`border${side}Width`]) || 0;
    const style = cs[`border${side}Style`];
    const color = cssColorToHex(cs[`border${side}Color`]);
    if (width <= 0 || !color || style === 'none' || style === 'hidden') return null;
    return { width, color };
  });
}

function shapeItemsFor(el, cs, box) {
  const items = [];
  const fill = cssColorToHex(cs.backgroundColor);
  const borders = borderOf(cs);
  const visible = borders.filter(Boolean);

  // 只有一条边有边框 → 画一条线，比画整圈框忠实得多
  if (!fill && visible.length === 1) {
    const index = borders.findIndex(Boolean);
    const side = SIDES[index];
    const line = { color: visible[0].color, width: pxToPt(visible[0].width) };
    if (side === 'Top' || side === 'Bottom') {
      const y = side === 'Top' ? box.y : box.y + box.h;
      items.push({ kind: 'line', x: box.x, y, w: box.w, h: 0, line });
    } else {
      const x = side === 'Left' ? box.x : box.x + box.w;
      items.push({ kind: 'line', x, y: box.y, w: 0, h: box.h, line });
    }
    return items;
  }

  if (!fill && !visible.length) return items;

  const radiusPx = parseFloat(cs.borderTopLeftRadius) || 0;
  const maxRadius = Math.min(box.w, box.h) / 2;
  const radius = Math.min(pxToIn(radiusPx), maxRadius);

  items.push({
    kind: 'rect',
    x: box.x, y: box.y, w: box.w, h: box.h,
    radius,
    fill: fill || null,
    line: visible.length ? { color: visible[0].color, width: pxToPt(visible[0].width) } : null
  });
  return items;
}

/* ---------- 内联 SVG → 位图 ---------- */

const SVG_STYLE_PROPS = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap',
  'stroke-linejoin', 'stroke-dasharray', 'opacity', 'font-family', 'font-size',
  'font-weight', 'text-anchor', 'letter-spacing', 'dominant-baseline', 'paint-order'
];

function inlineSvgStyles(source, clone, win) {
  const srcNodes = [source, ...source.querySelectorAll('*')];
  const dstNodes = [clone, ...clone.querySelectorAll('*')];
  srcNodes.forEach((node, index) => {
    const target = dstNodes[index];
    if (!target) return;
    const cs = win.getComputedStyle(node);
    const decls = SVG_STYLE_PROPS
      .map(prop => [prop, cs.getPropertyValue(prop)])
      .filter(([, value]) => value && value !== 'none' && value !== 'normal')
      .map(([prop, value]) => `${prop}:${value}`);
    if (decls.length) target.setAttribute('style', decls.join(';'));
  });
}

async function svgToImageData(svgEl, box, win) {
  const width = Math.max(1, Math.round(box.w / PX_TO_IN));
  const height = Math.max(1, Math.round(box.h / PX_TO_IN));
  const clone = svgEl.cloneNode(true);
  inlineSvgStyles(svgEl, clone, win);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${width} ${height}`);

  const xml = new XMLSerializer().serializeToString(clone);
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);

  const image = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('SVG 栅格化失败'));
    img.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * SVG_RASTER_SCALE);
  canvas.height = Math.round(height * SVG_RASTER_SCALE);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

/* ---------- 一个元素 → 若干 PPTX 图元 ---------- */

async function itemsForElement(el, win, out) {
  const tag = String(el.tagName || '').toUpperCase();
  if (SKIP_TAGS.has(tag)) return;

  const cs = win.getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return;

  const box = boxOf(el, win);
  if (box.w <= 0.01 || box.h <= 0.01) return;

  if (tag === 'IMG') {
    const src = el.currentSrc || el.src;
    if (!src) return;
    const nw = el.naturalWidth || 0;
    const nh = el.naturalHeight || 0;
    if (!nw || !nh) { out.push({ kind: 'image', ...box, data: src }); return; }
    // 模板里的配图都是 object-fit:contain，按 contain 还原实际绘制区域
    const scale = Math.min(box.w / pxToIn(nw), box.h / pxToIn(nh));
    const w = pxToIn(nw) * scale;
    const h = pxToIn(nh) * scale;
    out.push({ kind: 'image', x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h, data: src });
    return;
  }

  if (tag === 'SVG') {
    try {
      const data = await svgToImageData(el, box, win);
      out.push({ kind: 'image', ...box, data });
    } catch (error) {
      out.push({ kind: 'issue', text: '示意图未能转换' });
    }
    return;
  }

  out.push(...shapeItemsFor(el, cs, box));

  if (!hasBlockChild(el)) {
    const runs = trimRuns(collectRuns(el, win));
    if (runs.length) {
      const fontSize = pxToPt(parseFloat(cs.fontSize) || 16);
      const lineHeightPx = parseFloat(cs.lineHeight);
      out.push({
        kind: 'text',
        ...box,
        runs,
        fontSize,
        fontFace: (cs.fontFamily || '').split(',')[0].replace(/["']/g, '').trim() || 'PingFang SC',
        align: alignOf(cs),
        valign: verticalAlignOf(cs),
        lineSpacing: Number.isFinite(lineHeightPx) ? pxToPt(lineHeightPx) : null
      });
    }
    return;
  }

  for (const child of el.children) await itemsForElement(child, win, out);
}

async function extractSlide(doc) {
  const win = doc.defaultView;
  const root = doc.querySelector('.slide') || doc.body;
  const items = [];
  const issues = [];

  for (const child of [root, ...root.children]) {
    if (child === root) continue; // 根节点只用来取背景色
    await itemsForElement(child, win, items);
  }
  // .slide 自身如果有背景/边框，也要画
  const rootStyle = win.getComputedStyle(root);
  const background = cssColorToHex(rootStyle.backgroundColor);
  for (const item of items) if (item.kind === 'issue') issues.push(item.text);

  return { items: items.filter(item => item.kind !== 'issue'), background, issues };
}

/* ---------- 写入 PPTX ---------- */

function addItemsToSlide(pptx, pptxSlide, items, background) {
  if (background) pptxSlide.background = { color: background };

  for (const item of items) {
    if (item.kind === 'rect') {
      // 形状名用字符串常量：不同版本的 bundle 对 ShapeType 的导出位置不一样
      const shape = item.radius > 0.01 ? 'roundRect' : 'rect';
      const options = {
        x: item.x, y: item.y, w: Math.max(item.w, 0.02), h: Math.max(item.h, 0.02),
        fill: item.fill ? { color: item.fill } : { type: 'none' }
      };
      if (item.line) options.line = { color: item.line.color, width: item.line.width };
      if (item.radius > 0.01) options.rectRadius = item.radius;
      pptxSlide.addShape(shape, options);
      continue;
    }
    if (item.kind === 'line') {
      pptxSlide.addShape('line', {
        x: item.x, y: item.y, w: item.w, h: item.h,
        line: { color: item.line.color, width: item.line.width }
      });
      continue;
    }
    if (item.kind === 'image') {
      try {
        pptxSlide.addImage({ data: item.data, x: item.x, y: item.y, w: item.w, h: item.h });
      } catch { /* 单张图片失败不影响整页 */ }
      continue;
    }
    if (item.kind === 'text') {
      const options = {
        x: item.x, y: item.y, w: Math.max(item.w, 0.05), h: Math.max(item.h, 0.05),
        fontSize: item.fontSize,
        fontFace: item.fontFace,
        color: item.runs[0]?.options.color || '000000',
        align: item.align,
        valign: item.valign,
        margin: 0,
        wrap: true
      };
      if (item.lineSpacing) options.lineSpacing = item.lineSpacing;
      pptxSlide.addText(item.runs, options);
    }
  }
}

function pptxFileName() {
  const base = String(state.deckTopic || '幻灯片').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60).trim();
  return `${base || '幻灯片'}.pptx`;
}

function setPptxStage(patch = {}) {
  const stage = $('#pptxStage');
  if (!stage) return;
  if (patch.state) stage.dataset.state = patch.state;
  const progress = $('#pptxProgress');
  if (progress) progress.hidden = patch.state !== 'busy' && patch.done !== true;
  if (patch.progress !== undefined) {
    const bar = $('#pptxProgressBar');
    if (bar) bar.style.width = `${Math.round(patch.progress * 100)}%`;
  }
  if (patch.text !== undefined && $('#pptxProgressText')) $('#pptxProgressText').textContent = patch.text;
  if (patch.done !== undefined && $('#pptxDone')) $('#pptxDone').hidden = !patch.done;
}

$('#pptxDone')?.addEventListener('click', () => exportPptx());

// 主入口：把当前整本 HTML 导成可编辑 PPTX
async function exportPptx() {
  if (!state.htmlSlides?.length) {
    toast('还没有可导出的页面', '先「确认大纲，生成 HTML」，再导出 PPTX。');
    return;
  }
  if (exportPptx.busy) return;
  exportPptx.busy = true;

  const button = $('#exportBtn');
  const label = button?.textContent;
  if (button) { button.disabled = true; button.textContent = '正在生成 PPTX…'; }
  state.deckView = 'pptx';
  $$('#deckViewSeg button').forEach(item => item.classList.toggle('active', item.dataset.deckView === 'pptx'));
  syncDeckView();
  setPptxStage({ state: 'busy', progress: 0, text: '正在准备导出…', done: false });

  try {
    const PptxGenJS = await ensurePptxLib();
    const pptx = new PptxGenJS();
    pptx.defineLayout({ name: 'PA_16x9', width: SLIDE_W_IN, height: SLIDE_H_IN });
    pptx.layout = 'PA_16x9';
    pptx.author = 'PromptAtlas';
    pptx.title = state.deckTopic || '幻灯片';

    const total = state.htmlSlides.length;
    const issues = [];

    for (let index = 0; index < total; index++) {
      setPptxStage({ progress: index / total, text: `正在解析第 ${index + 1} / ${total} 页…` });
      const item = state.htmlSlides[index];
      const outline = state.slides[index];
      const html = composeSlideHtml(item.html, outline);
      let measured = null;
      try {
        measured = await measureSlide(html);
        const { items, background, issues: pageIssues } = await extractSlide(measured.doc);
        const pptxSlide = pptx.addSlide();
        addItemsToSlide(pptx, pptxSlide, items, background);
        if (pageIssues.length) issues.push(`第 ${index + 1} 页：${pageIssues.join('、')}`);
      } catch (error) {
        issues.push(`第 ${index + 1} 页解析失败（${error.message}）`);
      } finally {
        measured?.cleanup();
      }
    }

    setPptxStage({ progress: 0.97, text: '正在打包文件…' });
    await pptx.writeFile({ fileName: pptxFileName() });
    setPptxStage({ state: 'done', progress: 1, text: `已导出 ${total} 页`, done: true });
    if (typeof saveTaskRun === 'function') {
      saveTaskRun('pptx', state.deckTopic, {
        'input.json': JSON.stringify({ pages: total, style: state.deckStyle, issues }, null, 2)
      });
    }
    toast('PPTX 已导出', issues.length
      ? `${total} 页已导出，有 ${issues.length} 处需要留意：${issues.join('；')}`
      : `${total} 页已导出为可编辑 PPTX，文字都能直接改。`);
  } catch (error) {
    setPptxStage({ state: 'error', text: '导出失败' });
    toast('导出失败', error.message);
  } finally {
    exportPptx.busy = false;
    if (button) { button.disabled = false; if (label) button.textContent = label; }
  }
}
