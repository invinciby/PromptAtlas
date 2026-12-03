/* ============================ 配色推荐 ============================ */

const COLOR_TYPE_LABEL = { gradient: '渐变', shades: '明暗', palette: '配色' };
const colorCache = new Map();
let colorPalettes = [];

function colorNormalize(value) {
  const raw = String(value || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(raw)) return '#' + raw.split('').map(c => c + c).join('').toUpperCase();
  return /^[0-9a-f]{6}$/i.test(raw) ? '#' + raw.toUpperCase() : null;
}

function renderColorResults() {
  $('#colorResults').innerHTML = colorPalettes.map((p, i) => `<article class="color-card"><header><b>${esc(p.name)}</b><span>${COLOR_TYPE_LABEL[p.type] || '配色'} · ${p.colors.length} 色</span></header><div class="color-strip">${p.colors.map(c => `<button type="button" style="background:${esc(c)}" data-copy="${esc(c)}" title="点击复制 ${esc(c)}"></button>`).join('')}</div><footer><code>${esc(p.colors.join(' '))}</code><button type="button" class="mini" data-apply="${i}">用于提示词</button></footer></article>`).join('');
}

async function loadColorPalettes() {
  const note = $('#colorNote');
  const hex = colorNormalize($('#colorHexInput').value);
  if (!hex) {
    note.hidden = false; note.classList.add('error');
    note.textContent = '请输入有效的 HEX，例如 #0C8A72';
    return;
  }
  $('#colorHexInput').value = hex;
  $('#colorPicker').value = hex.toLowerCase();
  note.classList.remove('error');
  if (colorCache.has(hex)) { colorPalettes = colorCache.get(hex); note.hidden = true; renderColorResults(); return; }
  const button = $('#colorFetch');
  button.disabled = true;
  note.hidden = false;
  note.textContent = '正在从 ColorSpace 获取配色…';
  try {
    const response = await fetch(`/api/color-palette?hex=${encodeURIComponent(hex)}`, { credentials: 'same-origin' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error?.message || data.error || `请求失败 ${response.status}`);
    colorCache.set(hex, data.palettes);
    colorPalettes = data.palettes;
    note.hidden = true;
    renderColorResults();
  } catch (error) {
    note.classList.add('error');
    note.textContent = `获取失败：${error.message}`;
  } finally {
    button.disabled = false;
  }
}

function applyColorsToPrompt(palette) {
  if (!palette) return;
  const field = $('#imagePrompt');
  const line = `配色 HEX：${palette.colors.join(', ')}（${palette.name}）`;
  const base = field.value.replace(/\n?配色 HEX：.*$/m, '').trimEnd();
  field.value = `${base}\n${line}`.trimStart().slice(0, 1200);
  field.dispatchEvent(new Event('input', { bubbles: true }));
  go('image');
  toast('已写入图片提示词', line);
}

$('#colorBtn')?.addEventListener('click', () => go('color'));
$('#colorFetch').addEventListener('click', loadColorPalettes);
$('#colorHexInput').addEventListener('keydown', event => {
  if (event.key === 'Enter') { event.preventDefault(); loadColorPalettes(); }
});
$('#colorPicker').addEventListener('input', event => { $('#colorHexInput').value = event.target.value.toUpperCase(); });
$('#colorPicker').addEventListener('change', loadColorPalettes);
$('#colorResults').addEventListener('click', event => {
  const apply = event.target.closest('[data-apply]');
  if (apply) { applyColorsToPrompt(colorPalettes[Number(apply.dataset.apply)]); return; }
  const swatch = event.target.closest('[data-copy]');
  if (swatch && navigator.clipboard) navigator.clipboard.writeText(swatch.dataset.copy).then(() => toast('已复制', swatch.dataset.copy)).catch(() => {});
});

