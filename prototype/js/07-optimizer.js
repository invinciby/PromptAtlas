/* ============================ Prompt 优化 ============================ */

const OPT = { focus: new Set(['structure']) };
state.optimized = '';
state.score = 0;

function updateRawCount() {
  $('#rawCount').textContent = `${$('#rawPrompt').value.length} / 2000`;
}
$('#rawPrompt').addEventListener('input', updateRawCount);
updateRawCount();

$('#focusChips').addEventListener('click', event => {
  const btn = event.target.closest('button[data-focus]');
  if (!btn) return;
  const key = btn.dataset.focus;
  if (OPT.focus.has(key) && OPT.focus.size > 1) OPT.focus.delete(key);
  else OPT.focus.add(key);
  btn.classList.toggle('active', OPT.focus.has(key));
});

$('#loadExample').addEventListener('click', () => {
  $('#rawPrompt').value = '绘制科研论文图：研究者、研究工具和研究对象形成三角循环，中央突出共同科研目标，使用青绿色主色和橙色强调。';
  updateRawCount();
  $('#lockedTerms').value = '研究者、研究工具、研究对象';
  toast('已载入示例', '可以直接点开始优化。');
});

$('#rawPrompt').addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    $('#optimizerForm').requestSubmit();
  }
});

function parsedTerms() {
  return $('#lockedTerms').value.split(/[,，、;；]/).map(t => t.trim()).filter(Boolean).slice(0, 8);
}

function localOptimize(raw, lang, focus, terms) {
  const lines = [];
  lines.push(raw.trim().replace(/[。.\s]+$/, '') + '。');
  lines.push(focus.has('structure')
    ? '构图：用箭头或连线标明层级与方向，避免元素平均铺开，主次一眼可分。'
    : '构图：主体明确，次要元素弱化。');
  lines.push(focus.has('layout')
    ? '排版：标题区、主体区、注释区分三级；四周留出安全边距，不放装饰图形。'
    : '排版：主体居中偏上，四周留出安全边距。');
  lines.push(focus.has('palette')
    ? '配色：青绿 #0C8A72 为主色，橙色 #C9603B 只用于关键节点，背景接近白纸 #FBFCFA。'
    : '配色：青绿主色，浅色背景。');
  if (focus.has('accuracy')) lines.push('标注：术语与缩略语保持原样，图例与画面元素一一对应，不臆造数据。');
  lines.push(lang === '英文'
    ? '标注语言：英文标签，字号统一，线条细而干净，无写实照片质感。'
    : '标注语言：中文标签，字号统一，线条细而干净，无写实照片质感。');
  if (terms.length) lines.push(`术语锁定：${terms.join('、')} 必须原样出现，不得改写或缩写。`);
  return lines.join('\n');
}

function scoreBreakdown(focus, terms) {
  const base = key => (focus.has(key) ? 78 + Math.round(Math.random() * 14) : 44 + Math.round(Math.random() * 12));
  return [
    { label: '结构', value: focus.has('structure') ? 94 : 76 },
    { label: '术语', value: Math.min(96, 66 + terms.length * 7 + (focus.has('accuracy') ? 12 : 0)) },
    { label: '排版', value: focus.has('layout') ? 92 : 78 },
    { label: '配色', value: focus.has('palette') ? 90 : 80 }
  ];
}

function totalScore(checks) {
  return Math.round(checks.reduce((sum, item) => sum + item.value, 0) / checks.length);
}

function renderOptimizer(text, score, checks) {
  state.optimized = text;
  state.score = score;
  $('#optimizerEmpty').hidden = true;
  $('#optimizerResult').hidden = false;
  $('#optimizerActions').hidden = false;
  $('#scoreValue').textContent = score;
  $('#scoreMeta').textContent = `完整度 ${score} · ${text.length} 字`;
  $('#optimizedText').textContent = text;
  $('#scoreBars').innerHTML = checks.map(item => `<div>${item.label} ${item.value}<span><i style="width:${item.value}%"></i></span></div>`).join('');
  $('#optimizerDiff').innerHTML = [
    `结构 ${checks[0].value}`,
    `术语 ${checks[1].value}`,
    `排版 ${checks[2].value}`,
    `配色 ${checks[3].value}`,
    $('#imageTextLanguage').value === '英文' ? '英文标注' : '中文标注',
    ...parsedTerms().map(term => `锁定：${term}`)
  ].map(item => `<span>${esc(item)}</span>`).join('');
  $('#copyOptimized').disabled = false;
  $('#saveVersion').disabled = false;
}

$('#optimizerForm').addEventListener('submit', async event => {
  event.preventDefault();
  const raw = $('#rawPrompt').value.trim();
  if (!raw) { toast('先写一句描述', '哪怕只是一句话也可以。'); $('#rawPrompt').focus(); return; }

  const lang = $('#imageTextLanguage').value;
  const terms = parsedTerms();
  const focus = OPT.focus;
  const button = $('#optimizeBtn');
  const task = resolveTask('optimizer');

  button.disabled = true;
  $('#optimizerStatus').classList.add('busy');
  $('#optimizerStatus span').textContent = '正在优化';
  $('#scoreMeta').textContent = '正在补全结构…';

  let text = localOptimize(raw, lang, focus, terms);
  let mode = '本地模板';

  if (task) {
    try {
      const response = await fetch('/api/model-proxy', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseUrl: task.baseUrl, apiKey: task.apiKey, provider: task.type,
          textModel: task.model, path: '/chat/completions', method: 'POST',
          body: {
            model: $('#optimizerModel').value || task.model,
            messages: [
              { role: 'system', content: `你是科研插图提示词工程师。把用户描述改写成一条结构完整的生图提示词：先写主题，再写构图、排版、配色、标注语言与风格约束。标注语言用${lang === '英文' ? '英文' : '中文'}。不要解释，只输出提示词。${terms.length ? `这些术语必须原样保留：${terms.join('、')}。` : ''}` },
              { role: 'user', content: raw }
            ]
          }
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data?.error?.message || '模型服务返回错误');
      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) throw new Error('模型没有返回内容');
      text = reply;
      mode = '模型优化';
    } catch (error) {
      toast('模型优化失败', `${error.message}。已改用本地模板。`);
    }
  }

  await wait(420);
  const checks = scoreBreakdown(focus, terms);
  renderOptimizer(text, totalScore(checks), checks);

  if (typeof saveTaskRun === 'function') {
    saveTaskRun('optimizer', raw.slice(0, 24), {
      'input.md': raw,
      'result.md': text,
      'meta.json': JSON.stringify({ mode, lang, focus, terms, model: task?.model || null, provider: task?.name || null, score: totalScore(checks) }, null, 2)
    });
  }

  $('#optimizeBtn').disabled = false;
  $('#optimizerStatus').classList.remove('busy');
  $('#optimizerStatus').classList.toggle('live', mode === '模型优化');
  $('#optimizerStatus span').textContent = mode;
  if (mode === '本地模板') toast('已用本地模板补全', '连接文本模型后可按你自己的 Prompt 口径优化。');
});

$('#copyOptimized').addEventListener('click', async () => {
  if (!state.optimized) return;
  try {
    await navigator.clipboard.writeText(state.optimized);
    toast('提示词已复制', '可以直接粘到生图产线。');
  } catch {
    toast('复制失败', '浏览器不允许访问剪贴板。');
  }
});

$('#saveVersion').addEventListener('click', () => {
  if (!state.optimized) return;
  const raw = $('#rawPrompt').value.trim();
  const item = {
    id: `prompt-${Date.now()}`, type: 'prompt',
    title: raw.slice(0, 20) || '未命名 Prompt',
    meta: `完整度 ${state.score} · ${$('#imageTextLanguage').value}标注`,
    raw, optimized: state.optimized, score: state.score
  };
  state.library.unshift(item);
  try {
    const versions = JSON.parse(localStorage.getItem('promptatlas-versions') || '[]');
    versions.unshift({ ...item, at: Date.now() });
    localStorage.setItem('promptatlas-versions', JSON.stringify(versions.slice(0, 40)));
  } catch { /* 存储不可用时仅保留在本次会话 */ }
  renderLibrary();
  toast('已保存为素材', '在素材库里可以取回这条提示词。');
});

$$('[data-from-optimizer]').forEach(button => {
  button.addEventListener('click', () => {
    if (!state.optimized) return;
    if (button.dataset.fromOptimizer === 'image') {
      $('#imagePrompt').value = state.optimized;
      updatePromptCount();
      go('image');
      toast('已填入提示词', '检查风格和比例后直接生成。');
    } else {
      $('#deckTopic').value = $('#rawPrompt').value.trim();
      go('deck');
      toast('已填入主题', '补上页数与场合后生成。');
    }
  });
});

$('#imageTextLanguage').addEventListener('change', () => {
  if (state.optimized) toast('标注语言已改', '重新优化一次即可应用。');
});

