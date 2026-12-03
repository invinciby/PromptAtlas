/* ============================ 命令面板 ============================ */

function openPalette() {
  const dialog = $('#paletteDialog');
  $('#paletteInput').value = '';
  renderPalette('');
  dialog.showModal();
  setTimeout(() => $('#paletteInput').focus(), 30);
}

function paletteItems() {
  return [
    { label: '创作台', hint: '总览', icon: '◇', action: () => go('studio') },
    { label: '图片生成', hint: '产线 01', icon: '▤', action: () => go('image') },
    { label: '幻灯片生成', hint: '产线 02', icon: '▭', action: () => go('deck') },
    { label: 'Prompt 优化', hint: '产线 03', icon: '✦', action: () => go('optimizer') },
    { label: '素材库', hint: '资产', icon: '▦', action: () => go('library') },
    ...RECENTS.map(item => ({
      label: item.title, hint: item.type === 'deck' ? '幻灯片' : '图片', icon: item.type === 'deck' ? '▭' : '▤',
      action: () => openLibraryItem(item.id)
    }))
  ];
}

function renderPalette(query) {
  const items = paletteItems().filter(item => !query || `${item.label}${item.hint}`.toLowerCase().includes(query.toLowerCase()));
  $('#paletteList').innerHTML = items.length
    ? items.map((item, index) => `<button type="button" class="palette-row${index === 0 ? ' active' : ''}" data-palette="${index}"><i>${item.icon}</i><b>${esc(item.label)}</b><small>${esc(item.hint)}</small></button>`).join('')
    : '<div class="lib-empty">没有匹配的命令</div>';

  $$('#paletteList [data-palette]').forEach(button => {
    button.addEventListener('click', () => {
      items[Number(button.dataset.palette)].action();
      $('#paletteDialog').close();
    });
  });
}

$('#paletteBtn').addEventListener('click', openPalette);
$('#paletteInput').addEventListener('input', event => renderPalette(event.target.value));

$('#paletteInput').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    const first = $('#paletteList .palette-row');
    if (first) first.click();
  }
});

