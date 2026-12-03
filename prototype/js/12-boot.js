/* ============================ 启动 ============================ */

(function init() {
  const initial = location.hash.replace('#', '');
  setView(VIEW_TITLES[initial] ? initial : 'studio', { silent: true });
  refreshConnectionUI();
  renderRecent();
  renderLibrary();
  renderFilmstrip();
  renderPalette('');
})();
