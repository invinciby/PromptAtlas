/* ============================ 模型连接 ============================ */

const PROVIDER_TYPES = [
  { value: 'openai', label: 'OpenAI 兼容' },
  { value: 'compatible', label: '中转 / 兼容' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'anthropic', label: 'Anthropic' }
];

let draft = null;

function defaultConfig() {
  return {
    version: 2,
    providers: [{ id: 'p1', name: '默认服务', type: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: '' }],
    tasks: {
      outline: { providerId: 'p1', model: 'gpt-5' },
      html: { providerId: 'p1', model: 'gpt-5' },
      optimizer: { providerId: 'p1', model: 'gpt-5' },
      image: { providerId: 'p1', model: 'gpt-image-1' }
    }
  };
}

function openConnectDialog() {
  const saved = getConfig();
  draft = saved ? JSON.parse(JSON.stringify(saved)) : defaultConfig();
  if (!draft.providers.length) draft.providers.push(defaultConfig().providers[0]);
  renderConnectDialog();
  const note = $('#connectNote');
  note.hidden = true;
  note.classList.remove('error');
  $('#connectDialog').showModal();
}

$('#openConnect').addEventListener('click', openConnectDialog);
$('#modelsBtn').addEventListener('click', openConnectDialog);
$$('[data-close-dialog]').forEach(button => button.addEventListener('click', () => $('#connectDialog').close()));

function renderConnectDialog() {
  $('#providerList').innerHTML = draft.providers.map(provider => `
    <article class="provider-card" data-id="${esc(provider.id)}">
      <div class="provider-head">
        <input class="prov-name" type="text" value="${esc(provider.name || '')}" placeholder="服务名称" />
        <button type="button" class="mini" data-remove>移除</button>
      </div>
      <label class="row-field">
        <span>类型</span>
        <select class="prov-type">
          ${PROVIDER_TYPES.map(item => `<option value="${item.value}"${provider.type === item.value ? ' selected' : ''}>${item.label}</option>`).join('')}
        </select>
      </label>
      <label class="row-field">
        <span>Base URL</span>
        <input class="prov-url" type="url" value="${esc(provider.baseUrl || '')}" placeholder="https://api.openai.com/v1" />
      </label>
      <label class="row-field">
        <span>API Key</span>
        <span class="key-wrap">
          <input class="prov-key" type="password" autocomplete="off" value="${esc(provider.apiKey || '')}" placeholder="sk-…" />
          <button type="button" data-eye>显示</button>
        </span>
      </label>
      <div class="provider-foot">
        <button type="button" class="mini" data-test>测试连接</button>
        <span class="prov-note"></span>
      </div>
    </article>`).join('');

  $('#taskRows').innerHTML = Object.entries(TASK_LABELS).map(([task, label]) => {
    const current = draft.tasks?.[task] || {};
    return `<label class="row-field task-row" data-task="${task}">
      <span>${label}</span>
      <span class="task-controls">
        <select class="task-provider">
          ${draft.providers.map(provider => `<option value="${esc(provider.id)}"${provider.id === current.providerId ? ' selected' : ''}>${esc(provider.name || '未命名服务')}</option>`).join('')}
        </select>
        <input class="task-model" type="text" value="${esc(current.model || '')}" placeholder="模型名称" />
      </span>
    </label>`;
  }).join('');
}

function syncDraftFromDom() {
  $$('#providerList .provider-card').forEach(card => {
    const provider = draft.providers.find(item => item.id === card.dataset.id);
    if (!provider) return;
    provider.name = card.querySelector('.prov-name').value.trim() || '未命名服务';
    provider.type = card.querySelector('.prov-type').value;
    provider.baseUrl = card.querySelector('.prov-url').value.trim().replace(/\/+$/, '');
    provider.apiKey = card.querySelector('.prov-key').value.trim();
  });
  $$('#taskRows .task-row').forEach(row => {
    draft.tasks[row.dataset.task] = {
      providerId: row.querySelector('.task-provider').value,
      model: row.querySelector('.task-model').value.trim()
    };
  });
}

$('#addProvider').addEventListener('click', () => {
  syncDraftFromDom();
  const id = `p${Date.now().toString(36)}`;
  draft.providers.push({ id, name: `服务 ${draft.providers.length + 1}`, type: 'openai', baseUrl: '', apiKey: '' });
  renderConnectDialog();
});

$('#providerList').addEventListener('click', event => {
  const card = event.target.closest('.provider-card');
  if (!card) return;

  if (event.target.closest('[data-remove]')) {
    syncDraftFromDom();
    if (draft.providers.length === 1) {
      toast('至少保留一个服务', '删掉最后一个服务就无法调用模型了。');
      return;
    }
    draft.providers = draft.providers.filter(item => item.id !== card.dataset.id);
    const firstId = draft.providers[0].id;
    Object.values(draft.tasks).forEach(assignment => {
      if (!draft.providers.some(item => item.id === assignment.providerId)) assignment.providerId = firstId;
    });
    renderConnectDialog();
    return;
  }

  const eye = event.target.closest('[data-eye]');
  if (eye) {
    const input = card.querySelector('.prov-key');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    eye.textContent = show ? '隐藏' : '显示';
    return;
  }

  const test = event.target.closest('[data-test]');
  if (test) testProvider(card);
});

async function testProvider(card) {
  const note = card.querySelector('.prov-note');
  const baseUrl = card.querySelector('.prov-url').value.trim().replace(/\/+$/, '');
  const apiKey = card.querySelector('.prov-key').value.trim();
  const type = card.querySelector('.prov-type').value;

  note.classList.remove('error');
  if (!baseUrl || !apiKey) {
    note.classList.add('error');
    note.textContent = '先填 URL 和 Key';
    return;
  }
  note.textContent = '测试中…';
  try {
    const response = await fetch('/api/model-proxy', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ baseUrl, apiKey, provider: type, path: '/diagnostics', method: 'POST' })
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 401) throw new Error('本地未登录，先访问 /signin-with-chatgpt');
    if (!response.ok) throw new Error(data?.error?.message || data?.error || `返回 ${response.status}`);
    note.textContent = `正常 · ${data.modelCount || 0} 个模型 · ${data.latencyMs || 0}ms`;
  } catch (error) {
    note.classList.add('error');
    note.textContent = error.message;
  }
}

$('#testConnection').addEventListener('click', async () => {
  syncDraftFromDom();
  const note = $('#connectNote');
  note.hidden = false;
  note.classList.remove('error');
  note.textContent = '正在逐个测试服务…';
  const results = [];
  for (const provider of draft.providers) {
    if (!provider.baseUrl || !provider.apiKey) { results.push(`${provider.name}：未填写完整`); continue; }
    try {
      const response = await fetch('/api/model-proxy', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseUrl: provider.baseUrl, apiKey: provider.apiKey, provider: provider.type, path: '/diagnostics', method: 'POST' })
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) throw new Error('本地未登录，先访问 /signin-with-chatgpt');
      if (!response.ok) throw new Error(data?.error?.message || `返回 ${response.status}`);
      results.push(`${provider.name}：正常，${data.modelCount || 0} 个模型`);
    } catch (error) {
      results.push(`${provider.name}：${error.message}`);
    }
  }
  note.textContent = results.join('　|　');
});

$('#saveConnection').addEventListener('click', () => {
  syncDraftFromDom();
  const note = $('#connectNote');

  const bad = draft.providers.find(item => !/^https:\/\//.test(item.baseUrl) || !item.apiKey);
  if (bad) {
    note.hidden = false;
    note.classList.add('error');
    note.textContent = `「${bad.name}」的 Base URL 需要是 https:// 开头，并且填写 API Key。`;
    return;
  }
  const missing = Object.entries(draft.tasks).find(([, assignment]) => !assignment.model);
  if (missing) {
    note.hidden = false;
    note.classList.add('error');
    note.textContent = `「${TASK_LABELS[missing[0]]}」还没有指定模型名称。`;
    return;
  }

  setConfig(draft);
  $('#connectDialog').close();
  toast('配置已保存', '每个任务会使用你指定的服务与模型。');
});
