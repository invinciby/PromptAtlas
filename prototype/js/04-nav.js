/* ============================ 视图切换 ============================ */

function setView(view, { silent = false } = {}) {
  if (!VIEW_TITLES[view]) view = 'studio';
  state.view = view;
  $$('.view').forEach(el => el.classList.toggle('active', el.id === `view-${view}`));
  $$('.rail-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
  $('#topTitle').textContent = VIEW_TITLES[view];
  $('#scroller').scrollTop = 0;
  if (!silent && location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
  $$('.tab-item').forEach(el => el.classList.toggle('active', el.dataset.view === view));
  $('#topbar').classList.remove('scrolled');
  if (view === 'color' && typeof colorPalettes !== 'undefined' && !colorPalettes.length) loadColorPalettes();
}

function go(view, options) {
  setView(view, options);
  if (view === 'image') $('#imagePrompt').focus({ preventScroll: true });
}

$$('[data-view]').forEach(el => el.addEventListener('click', () => go(el.dataset.view)));
$$('[data-go]').forEach(el => el.addEventListener('click', () => go(el.dataset.go)));

window.addEventListener('hashchange', () => {
  const view = location.hash.replace('#', '');
  if (VIEW_TITLES[view]) setView(view, { silent: true });
});

$('#scroller').addEventListener('scroll', () => {
  $('#topbar').classList.toggle('scrolled', $('#scroller').scrollTop > 36);
});

/* ============================ 创作台 ============================ */

$$('.mode-card').forEach(card => {
  card.addEventListener('click', event => {
    if (event.target.closest('button')) return;
    go(card.querySelector('[data-go]').dataset.go);
  });
});

$('#quickMode').addEventListener('click', event => {
  const btn = event.target.closest('button[data-quick]');
  if (!btn) return;
  state.quickMode = btn.dataset.quick;
  $$('#quickMode button').forEach(item => item.classList.toggle('active', item === btn));
});

$('#quickstartForm').addEventListener('submit', event => {
  event.preventDefault();
  const prompt = $('#quickPrompt').value.trim();
  if (state.quickMode === 'image') {
    if (prompt) $('#imagePrompt').value = prompt;
    go('image');
  } else {
    if (prompt) $('#deckTopic').value = prompt;
    go('deck');
  }
  if (!prompt) toast('还没有写内容', '先描述你想做的图或主题，再开始。');
});

$('#quickPrompt').addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    $('#quickstartForm').requestSubmit();
  }
});

