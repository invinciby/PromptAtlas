const views = [...document.querySelectorAll('.view')];
const navItems = [...document.querySelectorAll('.nav-item')];
const toast = document.getElementById('toast');

async function loadCurrentUser() {
  const name = document.getElementById('userName');
  const email = document.getElementById('userEmail');
  const avatar = document.getElementById('userAvatar');
  const action = document.getElementById('userAction');

  try {
    const response = await fetch('/api/session', { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const session = await response.json();
    if (!session.authenticated) throw new Error('anonymous');

    name.textContent = session.user.name;
    email.textContent = session.user.email || '个人工作区';
    avatar.textContent = [...session.user.name][0]?.toUpperCase() || 'U';
    action.textContent = '退出';
    action.href = '/signout-with-chatgpt?return_to=/';
    document.documentElement.dataset.authenticated = 'true';
  } catch {
    name.textContent = '尚未登录';
    email.textContent = '登录后同步个人内容库';
    avatar.textContent = '?';
    action.textContent = '登录';
    action.href = '/signin-with-chatgpt?return_to=/';
  }
}

loadCurrentUser();

function showToast(title, message = '操作成功') {
  toast.querySelector('b').textContent = title;
  toast.querySelector('small').textContent = message;
  toast.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function openView(id) {
  views.forEach(view => view.classList.toggle('active', view.id === id));
  navItems.forEach(item => item.classList.toggle('active', item.dataset.view === id));
  window.location.hash = id;
  window.scrollTo({ top: 0, behavior: 'smooth' });
  document.querySelector('.sidebar').classList.remove('open');
}

navItems.forEach(item => item.addEventListener('click', () => openView(item.dataset.view)));
document.querySelectorAll('[data-open-view]').forEach(btn => btn.addEventListener('click', () => openView(btn.dataset.openView)));
if (location.hash && document.querySelector(location.hash)) openView(location.hash.slice(1));

document.querySelector('.mobile-menu').addEventListener('click', () => document.querySelector('.sidebar').classList.toggle('open'));

const filterButtons = [...document.querySelectorAll('[data-filter]')];
function filterGallery(category) {
  document.querySelectorAll('.gallery-card').forEach(card => card.classList.toggle('hidden', category !== '全部' && card.dataset.category !== category));
  document.querySelectorAll('.filter-pills [data-filter]').forEach(btn => btn.classList.toggle('active', btn.dataset.filter === category));
  if (!document.getElementById('discover').classList.contains('active')) openView('discover');
}
filterButtons.forEach(btn => btn.addEventListener('click', () => filterGallery(btn.dataset.filter)));

const heatGrid = document.getElementById('heatGrid');
const heatColors = ['#2b7784','#4c98a0','#9bc7bc','#f1d9aa','#e79a74','#cf5b4f'];
if (heatGrid) {
  for (let i = 0; i < 96; i++) {
    const cell = document.createElement('i');
    cell.style.background = heatColors[(i * 7 + Math.floor(i / 12) * 3) % heatColors.length];
    heatGrid.appendChild(cell);
  }
}

document.querySelectorAll('.like').forEach(btn => btn.addEventListener('click', event => {
  event.stopPropagation();
  const liked = btn.classList.toggle('liked');
  const current = Number(btn.textContent.replace(/\D/g, ''));
  btn.textContent = `${liked ? '♥' : '♡'} ${current + (liked ? 1 : -1)}`;
}));

const search = document.getElementById('globalSearch');
search.addEventListener('input', () => {
  const query = search.value.trim().toLowerCase();
  if (!document.getElementById('discover').classList.contains('active')) openView('discover');
  document.querySelectorAll('.gallery-card').forEach(card => card.classList.toggle('hidden', query && !card.textContent.toLowerCase().includes(query)));
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search.focus(); }
});

document.getElementById('randomExplore').addEventListener('click', () => {
  const cards = [...document.querySelectorAll('.gallery-card')];
  cards.sort(() => Math.random() - .5).forEach(card => document.getElementById('gallery').appendChild(card));
  showToast('灵感已刷新', '为你重新排列了一组案例');
});

document.querySelectorAll('.mode-card').forEach(card => card.addEventListener('click', () => {
  document.querySelectorAll('.mode-card').forEach(item => item.classList.remove('active'));
  card.classList.add('active');
}));

const rawPrompt = document.getElementById('rawPrompt');
rawPrompt.addEventListener('input', () => document.getElementById('charCount').textContent = `${rawPrompt.value.length} / 2000`);
rawPrompt.dispatchEvent(new Event('input'));
document.getElementById('loadExample').addEventListener('click', () => {
  rawPrompt.value = '绘制科研论文图：研究者、研究工具和研究对象形成三角循环，中央突出共同科研目标，使用青绿色主色和橙色强调。';
  rawPrompt.dispatchEvent(new Event('input'));
  showToast('示例已载入', '可以继续修改你的科研术语');
});

document.getElementById('optimizeBtn').addEventListener('click', async event => {
  const button = event.currentTarget;
  const original = button.textContent;
  const mode = document.querySelector('.mode-card.active').dataset.mode;
  const model = document.getElementById('optimizerModel').value;
  button.disabled = true;
  button.textContent = '◌ 正在分析科学语义…';
  await new Promise(resolve => setTimeout(resolve, 900));
  document.getElementById('optimizedPrompt').style.opacity = '.3';
  button.textContent = '◌ 正在重组视觉指令…';
  await new Promise(resolve => setTimeout(resolve, 850));
  document.getElementById('optimizedPrompt').style.opacity = '1';
  document.getElementById('scoreValue').textContent = mode === '科研严谨' ? '94' : '91';
  button.textContent = original;
  button.disabled = false;
  showToast('Prompt 优化完成', `${model} · ${mode}模式 · 生成 3 个候选版本`);
});

document.getElementById('copyPrompt').addEventListener('click', async () => {
  const value = document.getElementById('optimizedPrompt').innerText;
  try { await navigator.clipboard.writeText(value); showToast('已复制 Prompt', '可粘贴到任意生图模型'); }
  catch { showToast('复制内容已准备', '请手动选择并复制'); }
});

document.querySelectorAll('.model-options button').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.model-options button').forEach(item => item.classList.remove('active'));
  btn.classList.add('active');
}));

document.getElementById('generateBtn').addEventListener('click', async event => {
  const button = event.currentTarget;
  const cards = [...document.querySelectorAll('.generation-card')];
  cards.forEach(card => card.classList.add('generating'));
  button.disabled = true;
  await new Promise(resolve => setTimeout(resolve, 1800));
  cards.forEach(card => card.classList.remove('generating'));
  button.disabled = false;
  showToast('2 个方案生成完成', '本次为交互原型模拟结果');
});

document.getElementById('expandPrompt').addEventListener('click', () => {
  const area = document.getElementById('labPrompt');
  area.style.height = area.style.height === '210px' ? '105px' : '210px';
});

const modelDialog = document.getElementById('modelDialog');
document.getElementById('modelSettings').addEventListener('click', () => modelDialog.showModal());
document.querySelectorAll('.provider-tabs button').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.provider-tabs button').forEach(item => item.classList.remove('active'));
  btn.classList.add('active');
  const provider = btn.dataset.provider;
  const presets = {
    OpenAI: ['我的 OpenAI', 'https://api.openai.com/v1', 'gpt-image-1'],
    Gemini: ['我的 Gemini', 'https://generativelanguage.googleapis.com', 'gemini-2.5-flash-image'],
    Claude: ['我的 Claude', 'https://api.anthropic.com', 'claude-sonnet'],
    Compatible: ['自定义中转', 'https://your-api.example.com/v1', 'custom-model']
  }[provider];
  document.getElementById('configName').value = presets[0];
  document.getElementById('baseUrl').value = presets[1];
  document.getElementById('modelName').value = presets[2];
}));

document.getElementById('toggleKey').addEventListener('click', event => {
  const input = document.getElementById('apiKey');
  input.type = input.type === 'password' ? 'text' : 'password';
  event.currentTarget.textContent = input.type === 'password' ? '显示' : '隐藏';
});
document.getElementById('testConnection').addEventListener('click', async event => {
  const btn = event.currentTarget;
  btn.textContent = '测试中…';
  await new Promise(resolve => setTimeout(resolve, 900));
  btn.textContent = '✓ 格式有效';
  showToast('配置格式有效', '原型不会发起真实 API 请求');
});
document.getElementById('saveConnection').addEventListener('click', () => {
  const config = { name: document.getElementById('configName').value, baseUrl: document.getElementById('baseUrl').value, model: document.getElementById('modelName').value };
  localStorage.setItem('promptatlas-config', JSON.stringify(config));
  setTimeout(() => showToast('模型连接已保存', `${config.name} · 仅保存在当前浏览器`), 100);
});
