/* ============================ 导出独立 HTML ============================ */

// 把整本幻灯片打成一个自包含的 .html：双击就能看，不依赖这个项目、不联网。
// 风格包 CSS、占位图样式、用户配图（已是 dataURL）全部内联进去，
// 再套一层浏览外壳：页面居中缩放、左右键翻页、打印时一页一张。

const HTML_VIEWER_CSS = `
*{margin:0;padding:0;box-sizing:border-box}
body{background:#E9ECEF;font-family:"PingFang SC","Helvetica Neue",Arial,sans-serif;padding:0 24px 60px}
.pa-bar{position:sticky;top:0;z-index:9;display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 -24px 22px;padding:11px 24px;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border-bottom:1px solid rgba(0,0,0,.08);font-size:13px;color:#3A3A3C}
.pa-bar b{font-weight:600;color:#12211F}
.pa-bar .pa-hint{color:#8E8E93;font-size:12px}
.pa-page{position:relative;margin:0 auto 22px;background:#fff;box-shadow:0 8px 28px rgba(0,0,0,.12);overflow:hidden;border-radius:4px}
.pa-stage{transform-origin:top left;transform:scale(var(--s,1))}
@media (max-width:700px){body{padding:0 10px 32px}.pa-bar{margin:0 -10px 16px;padding:9px 12px}.pa-hint{display:none}}
@media print{
  @page{size:13.333in 7.5in;margin:0}
  body{background:#fff;padding:0}
  .pa-bar{display:none}
  .pa-page{width:13.333in!important;height:7.5in!important;margin:0;box-shadow:none;border-radius:0;break-after:page}
  .pa-page:last-child{break-after:auto}
  .pa-stage{transform:scale(var(--print-scale,1))!important}
}
`;

const HTML_VIEWER_JS = `
(function(){
  var pages = Array.prototype.slice.call(document.querySelectorAll('.pa-page'));
  function fit(){
    var avail = document.documentElement.clientWidth - 48;
    pages.forEach(function(page){
      var w = Number(page.dataset.w) || 1600;
      var h = Number(page.dataset.h) || 900;
      var scale = Math.min(1, avail / w);
      page.style.setProperty('--s', scale);
      page.style.width = Math.round(w * scale) + 'px';
      page.style.height = Math.round(h * scale) + 'px';
    });
  }
  window.addEventListener('resize', fit);
  fit();

  // 左右键 / 空格在页与页之间跳，和演示时的习惯保持一致
  var current = 0;
  function jump(delta){
    current = Math.max(0, Math.min(pages.length - 1, current + delta));
    var page = pages[current];
    if (page) page.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  document.addEventListener('keydown', function(event){
    if (event.key === 'ArrowRight' || event.key === 'PageDown') { event.preventDefault(); jump(1); }
    if (event.key === 'ArrowLeft' || event.key === 'PageUp') { event.preventDefault(); jump(-1); }
  });
  if (window.location.hash === '#print') window.print();
})();
`;

// 打印时一页正好是 13.333in（96dpi 下 1280px），画布越宽缩放越小
function printScaleFor(canvasW) {
  return Math.round((1280 / canvasW) * 10000) / 10000;
}

function htmlExportFileName() {
  const base = String(state.deckTopic || '幻灯片').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60).trim();
  return `${base || '幻灯片'}.html`;
}

function buildStandaloneHtml() {
  const pack = typeof currentSlidePack === 'function' ? currentSlidePack() : null;
  const designCss = pack?.css || (typeof EMERGENCY_CSS === 'string' ? EMERGENCY_CSS : '');
  const slotCss = typeof SLOT_CSS === 'string' ? SLOT_CSS : '';
  const canvasW = pack?.canvas?.w || 1600;
  const canvasH = pack?.canvas?.h || 900;

  const pages = state.htmlSlides.map((item, index) => {
    const slide = state.slides[index];
    // 图片仍然是渲染前注入：导出文件里存的是真实 dataURL，和本地看到的一致
    const inner = injectSlideImages(item.html, slide);
    return `<section class="pa-page" data-w="${canvasW}" data-h="${canvasH}" style="--print-scale:${printScaleFor(canvasW)}">
<div class="pa-stage" style="width:${canvasW}px;height:${canvasH}px">${inner}</div>
</section>`;
  }).join('\n');

  const title = String(state.deckTopic || '幻灯片').replace(/[<>&]/g, '');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
${designCss}
${slotCss}
${HTML_VIEWER_CSS}
</style>
</head>
<body>
<div class="pa-bar">
  <b>${title}</b>
  <span class="pa-hint">共 ${state.htmlSlides.length} 页 · ← → 翻页 · 打印时一页一张</span>
</div>
${pages}
<script>${HTML_VIEWER_JS}</script>
</body>
</html>`;
}

function exportDeckHtml() {
  if (!state.htmlSlides?.length) {
    toast('还没有可导出的页面', '先「确认大纲，生成 HTML」，再导出。');
    return;
  }
  try {
    const html = buildStandaloneHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = htmlExportFileName();
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    if (typeof saveTaskRun === 'function') {
      saveTaskRun('html-export', state.deckTopic, {
        'input.json': JSON.stringify({ pages: state.htmlSlides.length, style: state.deckStyle }, null, 2),
        'deck.html': html
      });
    }
    toast('HTML 已导出', `${state.htmlSlides.length} 页已打包成一个独立文件，双击即可打开，不依赖本项目。`);
  } catch (error) {
    toast('导出 HTML 失败', error.message);
  }
}

$('#exportHtmlBtn')?.addEventListener('click', () => exportDeckHtml());
