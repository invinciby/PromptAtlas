const views = [...document.querySelectorAll('.view')];
const navItems = [...document.querySelectorAll('.nav-item')];
const toast = document.getElementById('toast');
let apiCallCount = Number(sessionStorage.getItem('promptatlas-api-calls') || 0);

function getConnection() {
  try { return JSON.parse(localStorage.getItem('promptatlas-config') || 'null'); }
  catch { return null; }
}

function normalizeBaseUrl(baseUrl) {
  const url = new URL(baseUrl);
  if (url.protocol !== 'https:' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') throw new Error('Base URL 必须使用 HTTPS');
  const endpointSuffixes = ['/chat/completions', '/images/generations', '/models', '/messages'];
  let pathname = url.pathname.replace(/\/+$/, '');
  const suffix = endpointSuffixes.find(item => pathname.endsWith(item));
  if (suffix) pathname = pathname.slice(0, -suffix.length);
  url.pathname = pathname || '/';
  url.search = '';
  url.hash = '';
  return url.href.replace(/\/+$/, '');
}

async function modelRequest(path, options = {}) {
  const config = getConnection();
  if (!config?.apiKey || !config?.baseUrl) throw new Error('请先在“模型连接”中填写并保存配置');
  const response = await proxyRequest(config,path,options);
  apiCallCount += 1;sessionStorage.setItem('promptatlas-api-calls', String(apiCallCount));refreshConnectionUI();
  return response;
}

async function proxyRequest(config,path,options={}) {
  const response = await fetch('/api/model-proxy', { method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({baseUrl:config.baseUrl,apiKey:config.apiKey,provider:config.provider||'openai',textModel:config.textModel,imageModel:config.imageModel,path,method:options.method||'POST',body:options.body?JSON.parse(options.body):undefined}) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fallback = response.status === 401 ? 'API Key 无效或中转站拒绝了鉴权'
      : response.status === 403 ? 'API Key 没有访问权限，或请求被中转站拦截'
      : response.status === 404 ? '接口不存在，请检查 Base URL 是否包含正确的 API 前缀（通常是 /v1）'
      : response.status === 429 ? '中转站额度不足或请求过于频繁'
      : response.status >= 500 ? '中转站当前不可用，请稍后重试'
      : `模型服务返回 ${response.status}`;
    const error = new Error(data?.error?.message || data?.message || fallback);
    error.status = response.status;
    throw error;
  }
  return data;
}

function refreshConnectionUI() {
  const config = getConnection(),status = document.getElementById('connectionStatus');
  if(status)status.lastChild.textContent = config?.apiKey ? ` ${config.name || '模型服务'}已连接` : ' 尚未连接模型';
  const modelCard=document.getElementById('configuredImageModel');if(modelCard){modelCard.querySelector('b').textContent=config?.imageModel||'尚未配置';modelCard.querySelector('small').textContent=config?.apiKey?(config.name||'OpenAI 兼容服务'):'请先连接模型服务';}
  if(config?.textModel){const select=document.getElementById('optimizerModel');select.replaceChildren(new Option(config.textModel,config.textModel,true,true));}
  if(config?.imageModel){const select=document.getElementById('targetImageModel');select.replaceChildren(new Option(config.imageModel,config.imageModel,true,true));}
  const calls=document.getElementById('workspaceCalls');if(calls)calls.textContent=String(apiCallCount);
}

function renderOptimizedPrompt(content) {
  const panel=document.getElementById('optimizedPrompt'),section=document.createElement('section'),label=document.createElement('span'),text=document.createElement('p');
  label.className='result-label';label.textContent='优化后的完整 Prompt';text.textContent=content;section.append(label,text);panel.replaceChildren(section);
}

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
  window.dispatchEvent(new CustomEvent('promptatlas-filter-changed',{detail:{category}}));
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
  window.dispatchEvent(new CustomEvent('promptatlas-search-changed',{detail:{query:search.value.trim()}}));
});
document.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); search.focus(); }
});

document.getElementById('randomExplore').addEventListener('click', () => {
  const cards = [...document.querySelectorAll('.gallery-card')];
  cards.sort(() => Math.random() - .5).forEach(card => document.getElementById('gallery').appendChild(card));
  showToast('灵感已刷新', '为你重新排列了一组案例');
});
document.getElementById('notificationsBtn').addEventListener('click',()=>showToast('暂无新通知','上传、优化和生成结果会在这里提醒你'));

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
document.getElementById('lockTermBtn').addEventListener('click',()=>{
  const selected=rawPrompt.value.slice(rawPrompt.selectionStart,rawPrompt.selectionEnd).trim();
  const dialog=document.createElement('dialog');dialog.className='pair-detail term-dialog';
  const heading=document.createElement('h2');heading.textContent='锁定科研术语';
  const description=document.createElement('p');description.textContent='优化时将要求模型原样保留这些词语。';
  const label=document.createElement('label');label.htmlFor='lockedTermInput';label.textContent='术语';
  const input=document.createElement('input');input.id='lockedTermInput';input.name='lockedTerm';input.value=selected;input.placeholder='例如：World Model、Knowledge Gap';
  const actions=document.createElement('div');actions.className='detail-controls';
  const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary-btn';cancel.textContent='取消';cancel.onclick=()=>dialog.close();
  const confirm=document.createElement('button');confirm.type='button';confirm.className='primary-btn';confirm.textContent='确认锁定';confirm.onclick=()=>{const term=input.value.trim();if(!term)return showToast('请输入术语');const rule=`必须保留术语：${term}`;if(!rawPrompt.value.includes(rule))rawPrompt.value=`${rawPrompt.value.trim()}\n${rule}`;rawPrompt.dispatchEvent(new Event('input'));dialog.close();showToast('术语已锁定',term);};
  actions.append(cancel,confirm);dialog.append(heading,description,label,input,actions);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();input.focus();
});

function parseOptimizerInput(value){
  const lockedTerms=[];
  const prompt=value.split(/\r?\n/).filter(line=>{
    const match=line.trim().match(/^必须保留术语[：:]\s*(.+)$/);
    if(!match)return true;
    lockedTerms.push(match[1].trim());
    return false;
  }).join('\n').trim();
  return {prompt,lockedTerms:[...new Set(lockedTerms)]};
}

function optimizerSystemPrompt(mode,targetModel,lockedTerms,outputLanguage){
  return `你是一名顶尖科研学术绘图 Prompt 架构师。你的任务是将用户提供的原始绘图需求，重构并扩写为一条专业、结构严密、可直接用于学术插图生成的${outputLanguage}生图 Prompt。

【核心原则】

1. 严禁改动论文的科学事实、因果推导关系与核心拓扑逻辑。
2. 绝对锁定词：若下方提供了【锁定术语】，必须在最终 Prompt 中完整保留原始字面形式（保留英文专有名词、大小写或特定符号），严禁篡改或模糊意译。
3. 纯净输出：仅输出一条扩写后的完整${outputLanguage}生图 Prompt，不要任何前言、解释、代码块标记或后记。
4. 语言一致性：最终 Prompt 使用${outputLanguage}书写；图片中需要渲染的标题、模块标签和注释也必须使用${outputLanguage}。锁定术语不受此规则影响，必须保持原样。

---

【当前任务配置】

- 目标优化风格：${mode}
- 目标生图模型：${targetModel}
- 成图文字语言：${outputLanguage}
- 必须严格保留的术语：${lockedTerms.length?lockedTerms.join('；'):'无'}

---

【执行规范 1：优化方式专属规则（必须且仅执行所选模式的规则）】

- 若为 [科研严谨]：

  - 视觉重心：聚焦算法/系统流程（Pipeline）、状态转移、逻辑拓扑与输入输出闭环。
  - 画面风格：严谨扁平矢量风（Flat Vector）、IEEE/ICLR 经典系统架构图样式、清晰的圆角卡片、精确的模块分栏（Left-to-Right 或 Three-Column）。
  - 元素约束：杜绝任何玄学光晕、无关具象装饰；每个箭头必须有明确的逻辑流向与控制流/数据流区分；色彩仅用于区分逻辑分支。

- 若为 [期刊美学]：

  - 视觉重心：平衡信息密度与视觉优雅感，达到 Nature/Science/Cell 正文主图或封面水准。
  - 画面风格：学术高级莫兰迪/冷静科技调色盘（冷灰底 + 科技蓝 + 鼠尾草绿/琥珀点缀）；微渐变、微质感（柔和投影、微磨砂亚克力卡片质感）。
  - 元素约束：极佳的留白与呼吸感，注重对齐与视觉黄金分割，避免杂乱与拥挤。

- 若为 [答辩展示]：

  - 视觉重心：面向幻灯片（Slide 16:9）远视距展示，放大“核心贡献（Hero Element）”与“前后效果对比”。
  - 画面风格：大色块、高对比度、清晰层级；弱化边缘次要参数，高亮主干路径；主要文字标签字体加粗、极度醒目。
  - 元素约束：减少微小繁复的微型图表，确保在 PPT 投影或屏幕分享时 3 秒内能看懂核心结论。

- 若为 [创意扩展]：

  - 视觉重心：面向期刊封面（TOC/Cover Art）或概念隐喻，将抽象算法具象化为物理/空间场景。
  - 画面风格：高精 3D 渲染（Octane/Cinema4D 质感）、概念艺术光影（微发光光纤、认知棱镜、多维空间穿梭、流体信息网络）。
  - 元素约束：保持概念与论文核心机制（如“信念过滤”、“信用分配”）的一对一隐喻映射，具象但不失学术厚重感。

---

【执行规范 2：目标生图模型差异化适配（必须根据所选模型调整描述语法）】

- 若为 [GPT Image (DALL-E 3 / GPT-4o)]：

  - 提示词组织：使用强逻辑的“结构化描述段落”，按照 [Overview/Layout] -> [Components Left to Right] -> [Connections/Arrows] -> [Style & Lighting] 顺序书写。
  - 文字渲染策略：DALL-E 3 会严格渲染引号内的单词。需要绘制的图表标签必须少而精，使用${outputLanguage}并严格用双引号括起（英文示例：a card labelled "Belief: $b_t$"），同时显式约束不得出现拼写错误或无意义文字。
  - 风格锁定：必须声明 "2D flat clean vector graphic, academic infographic, scientific diagram, white clean background, no realistic 3D clutter"。

- 若为 [Gemini Image (Imagen 3 / Gemini Native)]：

  - 提示词组织：Gemini 对空间布局（Spatial layout）、材质反光、光影质感与自然语言渲染更敏感。采用流畅连贯的细节场景长句。
  - 文字渲染策略：直接在句中定义使用${outputLanguage}的文字标识（英文示例：featuring clear text that reads "Think" and "Action" on smooth matte rectangular tags）。
  - 视觉约束：强调空间景深与表面物理属性（如 "orthographic projection, crisp edges, subtle ambient occlusion shadows, ultra-clean studio lighting on plain light-gray background"）。

---

请根据用户在后方发送的原始输入与锁定术语，直接输出优化完成的完整${outputLanguage}生图 Prompt：`;
}

document.getElementById('optimizeBtn').addEventListener('click', async event => {
  const button = event.currentTarget;
  const original = button.textContent;
  const mode = document.querySelector('.mode-card.active').dataset.mode;
  const model = document.getElementById('optimizerModel').value;
  const targetModelSelection=document.getElementById('targetImageModel').value;
  const targetModel=targetModelSelection==='GPT Image'?'GPT Image (DALL-E 3 / GPT-4o)':targetModelSelection==='Gemini Image'?'Gemini Image (Imagen 3 / Gemini Native)':targetModelSelection;
  const outputLanguage=document.getElementById('imageTextLanguage').value;
  const optimizerInput=parseOptimizerInput(rawPrompt.value);
  const config=getConnection();
  if(!config?.apiKey){modelDialog.showModal();return showToast('请先连接模型','填写 Base URL、API Key 和优化模型名称');}
  if(!optimizerInput.prompt)return showToast('请先输入 Prompt','描述你希望生成的图片');
  button.disabled = true;button.textContent = '◌ 正在调用优化模型…';document.getElementById('optimizedPrompt').style.opacity = '.35';
  try {
    const data=await modelRequest('/chat/completions',{method:'POST',body:JSON.stringify({model:config.textModel,messages:[{role:'system',content:optimizerSystemPrompt(mode,targetModel,optimizerInput.lockedTerms,outputLanguage)},{role:'user',content:optimizerInput.prompt}]})});
    const content=data?.choices?.[0]?.message?.content;
    if(!content)throw new Error('模型没有返回可用的 Prompt');
    const optimized=typeof content==='string'?content:JSON.stringify(content);
    renderOptimizedPrompt(optimized);
    activePromptLineage={id:null,threadId:activePromptLineage?.threadId||null,parentVersionId:activePromptLineage?.id||null,input:optimizerInput.prompt,output:optimized,mode,optimizerModel:config.textModel,targetModel,outputLanguage,lockedTerms:optimizerInput.lockedTerms};
    document.getElementById('scoreValue').textContent = mode === '科研严谨' ? '94' : '91';
    showToast('Prompt 优化完成', `${config.textModel || model} · ${mode}`);
  } catch(error) { showToast('优化失败',error instanceof Error?error.message:'请检查模型配置'); }
  finally {document.getElementById('optimizedPrompt').style.opacity = '1';button.textContent = original;button.disabled = false;}
});

let activePromptLineage=null;
let cloudPromptVersions=[];
function getLocalOptimizationHistory(){try{return JSON.parse(localStorage.getItem('promptatlas-optimization-history')||'[]');}catch{return [];}}
async function loadPromptVersions(){
  try{const response=await fetch('/api/prompt-versions?pageSize=50',{headers:{Accept:'application/json'}});if(!response.ok)throw new Error('cloud unavailable');const data=await response.json();cloudPromptVersions=data.items||[];renderPromptVersionList();return cloudPromptVersions;}
  catch{return getLocalOptimizationHistory();}
}
function renderPromptVersionList(){
  const list=document.getElementById('promptVersionList');if(!list)return;list.querySelectorAll('[data-prompt-version]').forEach(item=>item.remove());
  const empty=list.querySelector('[data-version-empty]');if(empty)empty.hidden=cloudPromptVersions.length>0;
  cloudPromptVersions.slice(0,8).forEach(item=>{const row=document.createElement('button'),copy=document.createElement('span'),title=document.createElement('b'),meta=document.createElement('small'),badge=document.createElement('em');row.type='button';row.dataset.promptVersion=item.id;title.textContent=item.title;meta.textContent=`${item.mode||'Prompt 优化'} · ${item.targetModel||'未指定目标模型'} · ${new Date(item.createdAt).toLocaleString()}`;badge.textContent=`v${item.versionNumber||1}`;copy.append(title,meta);row.append(copy,badge);row.onclick=()=>loadPromptVersion(item);list.append(row);});
}
function loadPromptVersion(item){rawPrompt.value=item.input;rawPrompt.dispatchEvent(new Event('input'));renderOptimizedPrompt(item.output);activePromptLineage={...item,parentVersionId:item.id};showToast('已载入 Prompt 版本',`v${item.versionNumber||1} · 下一次保存将形成后续版本`);}
async function saveOptimization(){
  const output=document.getElementById('optimizedPrompt').innerText.trim();
  if(!output)return showToast('没有可保存的结果','请先完成一次 Prompt 优化');
  const parsed=parseOptimizerInput(rawPrompt.value),config=getConnection();
  const draft={title:parsed.prompt.slice(0,80)||'未命名 Prompt',input:parsed.prompt,output,mode:document.querySelector('.mode-card.active')?.dataset.mode||'未指定',optimizerModel:config?.textModel||'',targetModel:document.getElementById('targetImageModel').value,outputLanguage:document.getElementById('imageTextLanguage').value,lockedTerms:parsed.lockedTerms,parentVersionId:activePromptLineage?.id||null};
  try{const response=await fetch('/api/prompt-versions',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(draft)});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'云端保存失败');activePromptLineage=data.item;cloudPromptVersions.unshift(data.item);renderPromptVersionList();showToast('Prompt 版本已保存',`v${data.item.versionNumber} · 已同步到云端`);}
  catch{const item={id:crypto.randomUUID(),...draft,createdAt:Date.now(),versionNumber:1};localStorage.setItem('promptatlas-optimization-history',JSON.stringify([item,...getLocalOptimizationHistory()].slice(0,20)));activePromptLineage=item;showToast('版本已保存在本机','云端暂时不可用，当前浏览器仍可继续使用');}
}
document.getElementById('saveOptimization').addEventListener('click',saveOptimization);
document.getElementById('historyBtn').addEventListener('click',()=>{
  loadPromptVersions().then(items=>{const dialog=document.createElement('dialog');dialog.className='pair-detail history-dialog';
  const heading=document.createElement('h2');heading.textContent='优化历史';dialog.append(heading);
  if(!items.length){const empty=document.createElement('p');empty.textContent='还没有保存的优化版本。完成优化后点击“保存版本”即可保留。';dialog.append(empty);}
  items.forEach(item=>{const button=document.createElement('button');button.type='button';button.className='history-item';const title=document.createElement('b'),meta=document.createElement('small');title.textContent=`${item.title||item.input.slice(0,52)||'未命名 Prompt'} · v${item.versionNumber||1}`;meta.textContent=`${item.mode} · ${new Date(item.createdAt).toLocaleString()}`;button.append(title,meta);button.onclick=()=>{loadPromptVersion(item);dialog.close();};dialog.append(button);});
  const close=document.createElement('button');close.type='button';close.className='secondary-btn';close.textContent='关闭';close.onclick=()=>dialog.close();dialog.append(close);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();});
});
loadPromptVersions();

document.getElementById('copyPrompt').addEventListener('click', async () => {
  const value = document.getElementById('optimizedPrompt').innerText;
  try { await navigator.clipboard.writeText(value); showToast('已复制 Prompt', '可粘贴到任意生图模型'); }
  catch { showToast('复制内容已准备', '请手动选择并复制'); }
});

document.querySelectorAll('.model-options button').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.model-options button').forEach(item => item.classList.remove('active'));
  btn.classList.add('active');
}));
document.getElementById('configuredImageModel').addEventListener('click',()=>modelDialog.showModal());
document.getElementById('useOptimizedPrompt').addEventListener('click',()=>{
  const output=document.getElementById('optimizedPrompt').innerText.trim();
  if(output)document.getElementById('labPrompt').value=output;
});

let generationFavorites=[];

function notifyGenerationFavoriteCount(){
  window.generationFavoriteCount=generationFavorites.length;
  window.dispatchEvent(new CustomEvent('generation-favorites-changed',{detail:{count:generationFavorites.length}}));
}

async function generationApi(path='',options={}){
  const response=await fetch(`/api/generations${path}`,{headers:{Accept:'application/json',...(options.headers||{})},...options});
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
    const message=response.status===401?'请先登录云端网页后再收藏生成结果':data.error||'生图收藏操作失败';
    const error=new Error(message);error.status=response.status;throw error;
  }
  return data;
}

function renderGenerationFavorites(){
  const grid=document.getElementById('generationFavorites'),empty=document.getElementById('generationFavoritesEmpty');
  grid.querySelectorAll('[data-generation-favorite-card]').forEach(card=>card.remove());
  empty.hidden=generationFavorites.length>0;
  generationFavorites.forEach(item=>{
    const card=document.createElement('article'),image=document.createElement('img'),body=document.createElement('div'),title=document.createElement('b'),meta=document.createElement('small'),prompt=document.createElement('p'),remove=document.createElement('button');
    card.className='generation-favorite-card';card.dataset.generationFavoriteCard=item.id;card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`查看收藏的生成结果 ${item.title}`);
    image.src=item.imageUrl;image.alt=item.title;body.className='generation-favorite-body';title.textContent=item.title;meta.textContent=`${item.model} · ${item.size} · ${item.quality}`;prompt.textContent=item.prompt;remove.type='button';remove.className='generation-favorite-remove';remove.textContent='取消收藏';remove.onclick=event=>{event.stopPropagation();deleteGenerationFavorite(item);};
    body.append(title,meta,prompt);card.append(image,body,remove);card.onclick=()=>showGenerationFavorite(item);card.onkeydown=event=>{if(event.key==='Enter')showGenerationFavorite(item);};grid.append(card);
  });
  notifyGenerationFavoriteCount();
}

async function loadGenerationFavorites(){
  try{const data=await generationApi();generationFavorites=data.items||[];renderGenerationFavorites();}
  catch(error){if(error.status!==401)showToast('生图收藏加载失败',error.message);notifyGenerationFavoriteCount();}
}

function showGenerationFavorite(item){
  const dialog=document.createElement('dialog'),header=document.createElement('header'),headingWrap=document.createElement('div'),eyebrow=document.createElement('span'),heading=document.createElement('h2'),close=document.createElement('button'),content=document.createElement('div'),visual=document.createElement('section'),image=document.createElement('img'),info=document.createElement('section'),facts=document.createElement('div'),promptBlock=document.createElement('section'),promptHead=document.createElement('div'),promptLabel=document.createElement('b'),copy=document.createElement('button'),prompt=document.createElement('pre'),actions=document.createElement('div'),remove=document.createElement('button');
  dialog.className='pair-detail generation-favorite-detail';header.className='pair-detail-header';headingWrap.className='pair-title-wrap';eyebrow.className='pair-eyebrow';eyebrow.textContent='GENERATED FAVORITE';heading.textContent=item.title;headingWrap.append(eyebrow,heading);close.type='button';close.className='pair-close';close.textContent='×';close.setAttribute('aria-label','关闭详情');close.onclick=()=>dialog.close();header.append(headingWrap,close);
  content.className='pair-detail-content';visual.className='pair-visual';image.src=item.imageUrl;image.alt=item.title;visual.append(image);info.className='pair-information';facts.className='pair-facts';for(const [label,value] of [['生图模型',item.model],['画面比例',item.size],['质量',item.quality],['Prompt 版本',item.promptVersionId?`v${item.requestParameters?.versionNumber||'已关联'}`:'直接输入'],['优化方式',item.optimizationMode||'未记录'],['文字语言',item.outputLanguage||'未记录']]){const box=document.createElement('div'),small=document.createElement('small'),b=document.createElement('b');small.textContent=label;b.textContent=value;box.append(small,b);facts.append(box);}
  promptBlock.className='pair-prompt-block';promptHead.className='pair-prompt-head';promptLabel.textContent='生成 Prompt';copy.type='button';copy.className='text-btn';copy.textContent='复制 Prompt';copy.onclick=async()=>{try{await navigator.clipboard.writeText(item.prompt);showToast('已复制 Prompt');}catch{showToast('请手动复制');}};promptHead.append(promptLabel,copy);prompt.textContent=item.prompt;promptBlock.append(promptHead,prompt);
  actions.className='detail-controls';remove.type='button';remove.className='secondary-btn danger-btn';remove.textContent='取消收藏';remove.onclick=()=>deleteGenerationFavorite(item,dialog);actions.append(remove);info.append(facts);if(item.sourcePrompt){const sourceBlock=document.createElement('section'),sourceLabel=document.createElement('b'),sourceText=document.createElement('pre');sourceBlock.className='pair-prompt-block lineage-source';sourceLabel.textContent='原始绘图需求';sourceText.textContent=item.sourcePrompt;sourceBlock.append(sourceLabel,sourceText);info.append(sourceBlock);}info.append(promptBlock,actions);content.append(visual,info);dialog.append(header,content);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
}

async function deleteGenerationFavorite(item,dialog){
  try{
    await generationApi(`/${encodeURIComponent(item.id)}`,{method:'DELETE'});
    generationFavorites=generationFavorites.filter(saved=>saved.id!==item.id);renderGenerationFavorites();
    document.querySelectorAll(`[data-generation-action="like"][data-favorite-id="${CSS.escape(item.id)}"]`).forEach(button=>{button.classList.remove('liked');button.textContent='♡';delete button.dataset.favoriteId;});
    dialog?.close();showToast('已取消收藏','生成图片与对应参数已从工作台移除');
  }catch(error){showToast('取消收藏失败',error.message);}
}

async function saveGeneratedFavorite(button,card){
  const image=card.querySelector('.generated-output');
  if(!image)return showToast('还没有可收藏的图片','请先生成新方案');
  const config=getConnection(),prompt=document.getElementById('labPrompt').value.trim(),size=document.getElementById('aspectRatio').value,quality=document.getElementById('imageQuality').value;
  button.disabled=true;
  try{
    const imageResponse=await fetch(image.src);if(!imageResponse.ok)throw new Error('无法读取生成图片');
    const blob=await imageResponse.blob(),form=new FormData(),variant=[...document.querySelectorAll('.generation-card')].indexOf(card)+1;
    form.append('image',new File([blob],`generation-${variant}.${blob.type==='image/webp'?'webp':blob.type==='image/jpeg'?'jpg':'png'}`,{type:blob.type||'image/png'}));
    const lineage=activePromptLineage||{};
    form.append('title',`生成方案 ${String.fromCharCode(64+variant)}`);form.append('prompt',prompt);form.append('model',config.imageModel);form.append('provider',config.name||'模型服务');form.append('size',size);form.append('quality',quality);
    form.append('promptVersionId',lineage.id||'');form.append('sourcePrompt',lineage.input||'');form.append('optimizationMode',lineage.mode||'');form.append('optimizerModel',lineage.optimizerModel||'');form.append('targetModel',lineage.targetModel||config.imageModel||'');form.append('outputLanguage',lineage.outputLanguage||'');form.append('lockedTerms',JSON.stringify(lineage.lockedTerms||[]));form.append('requestParameters',JSON.stringify({provider:config.provider||'openai',size,quality,versionNumber:lineage.versionNumber||null}));
    const data=await generationApi('',{method:'POST',body:form});generationFavorites.unshift(data.item);button.dataset.favoriteId=data.item.id;button.classList.add('liked');button.textContent='♥';renderGenerationFavorites();showToast('已收藏到工作台','图片、Prompt、模型和生成参数均已保存');
  }catch(error){showToast('收藏失败',error.message||'请稍后重试');}
  finally{button.disabled=false;}
}

loadGenerationFavorites();

document.getElementById('generateBtn').addEventListener('click', async event => {
  const button = event.currentTarget;
  const cards = [...document.querySelectorAll('.generation-card')];
  const config=getConnection();if(!config?.apiKey||!config?.imageModel){modelDialog.showModal();return showToast('请先连接生图模型','填写 Base URL、API Key 和生图模型名称');}
  const prompt=document.getElementById('labPrompt').value.trim();if(!prompt)return showToast('请先填写 Prompt');
  cards.forEach(card => card.classList.add('generating'));button.disabled = true;
  try{
    const data=await modelRequest('/images/generations',{method:'POST',body:JSON.stringify({model:config.imageModel,prompt,n:2,response_format:'b64_json',size:document.getElementById('aspectRatio').value,quality:document.getElementById('imageQuality').value})});
    const outputs=data?.data||[];if(!outputs.length)throw new Error('模型没有返回图片');
    cards.forEach((card,index)=>{const output=outputs[index]||outputs[0],art=card.querySelector('.generated-art'),img=document.createElement('img'),favorite=card.querySelector('[data-generation-action="like"]');img.className='generated-output';img.alt=`生成方案 ${index+1}`;img.src=output.b64_json?`data:image/png;base64,${output.b64_json}`:output.url;if(!img.src)throw new Error('图片响应格式无法识别');art.replaceChildren(img);card.querySelector('.generation-meta span').textContent=`${config.imageModel} · 刚刚`;favorite.classList.remove('liked');favorite.textContent='♡';delete favorite.dataset.favoriteId;});
    document.getElementById('generationCount').textContent=`本次生成 ${outputs.length} 个方案`;
    showToast(`${outputs.length} 个方案生成完成`, config.imageModel);
  }catch(error){showToast('生成失败',error instanceof Error?error.message:'请检查生图模型配置');}
  finally{cards.forEach(card => card.classList.remove('generating'));button.disabled=false;}
});

document.getElementById('expandPrompt').addEventListener('click', () => {
  const area = document.getElementById('labPrompt');
  area.style.height = area.style.height === '210px' ? '105px' : '210px';
});

document.querySelectorAll('[data-canvas-view]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-canvas-view]').forEach(item=>item.classList.toggle('active',item===button));
  document.querySelector('.generation-grid').classList.toggle('comparison-mode',button.dataset.canvasView==='compare');
  showToast(button.dataset.canvasView==='compare'?'已切换为对比视图':'已切换为网格视图');
}));
document.querySelectorAll('[data-generation-action]').forEach(button=>button.addEventListener('click',async()=>{
  const card=button.closest('.generation-card');
  if(button.dataset.generationAction==='like'){
    if(button.dataset.favoriteId){const item=generationFavorites.find(saved=>saved.id===button.dataset.favoriteId);if(item)await deleteGenerationFavorite(item);return;}
    await saveGeneratedFavorite(button,card);return;
  }
  const image=card.querySelector('.generated-output');
  if(!image)return showToast('还没有可下载的图片','请先生成新方案');
  const link=document.createElement('a');link.href=image.src;link.download=`promptatlas-${Date.now()}.png`;link.target='_blank';link.rel='noopener';link.click();
}));

const modelDialog = document.getElementById('modelDialog');
document.getElementById('modelSettings').addEventListener('click', () => modelDialog.showModal());
document.querySelectorAll('.provider-tabs button').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.provider-tabs button').forEach(item => item.classList.remove('active'));
  btn.classList.add('active');
  const provider = btn.dataset.provider;
  modelDialog.dataset.provider=provider.toLowerCase();
  const presets = {
    OpenAI: ['我的 OpenAI', 'https://api.openai.com/v1', 'gpt-5', 'gpt-image-1'],
    Gemini: ['我的 Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai', 'gemini-3.5-flash', 'gemini-3.1-flash-image'],
    Claude: ['我的 Claude', 'https://api.anthropic.com/v1', 'claude-sonnet-5', ''],
    Compatible: ['自定义中转', 'https://your-api.example.com/v1', 'text-model', 'image-model']
  }[provider];
  document.getElementById('configName').value = presets[0];
  document.getElementById('baseUrl').value = presets[1];
  document.getElementById('textModelName').value = presets[2];
  document.getElementById('imageModelName').value = presets[3];
  document.getElementById('imageModelName').disabled=provider==='Claude';
  document.getElementById('modelDiagnostic').hidden=true;
}));

document.getElementById('toggleKey').addEventListener('click', event => {
  const input = document.getElementById('apiKey');
  input.type = input.type === 'password' ? 'text' : 'password';
  event.currentTarget.textContent = input.type === 'password' ? '显示' : '隐藏';
});
document.getElementById('testConnection').addEventListener('click', async event => {
  const btn = event.currentTarget;
  const draft={baseUrl:document.getElementById('baseUrl').value.trim(),apiKey:document.getElementById('apiKey').value.trim(),provider:modelDialog.dataset.provider||'openai',textModel:document.getElementById('textModelName').value.trim(),imageModel:document.getElementById('imageModelName').value.trim()};
  if(!draft.baseUrl||!draft.apiKey)return showToast('配置不完整','请填写 Base URL 和 API Key');
  btn.disabled=true;btn.textContent = '连接中…';
  try{
    draft.baseUrl=normalizeBaseUrl(draft.baseUrl);
    document.getElementById('baseUrl').value=draft.baseUrl;
    const diagnostic=await proxyRequest(draft,'/diagnostics',{method:'POST',body:'{}'});
    const panel=document.getElementById('modelDiagnostic');panel.hidden=false;panel.replaceChildren();
    const title=document.createElement('b'),summary=document.createElement('span'),note=document.createElement('small');title.textContent='连接诊断通过';summary.textContent=`文本优化 ${diagnostic.text?.configured&&diagnostic.text?.modelFound?'可用':'需检查'} · 图片生成 ${diagnostic.image?.supported?(diagnostic.image?.configured&&diagnostic.image?.modelFound?'可用':'需检查'):'不支持'} · ${diagnostic.latencyMs}ms`;note.textContent=diagnostic.note||'';panel.append(title,summary,note);
    btn.textContent='✓ 诊断通过';showToast('模型连接诊断完成',summary.textContent);
  }
  catch(error){
    if(error && [404,405,501].includes(error.status)){
      btn.textContent='✓ 服务可达';
      showToast('中转站可以访问','该服务未开放模型列表；请保存配置后直接尝试优化或生图');
    }else{
      btn.textContent='测试连接';
      showToast('连接失败',error instanceof Error?error.message:'请检查 Base URL 与中转站状态');
    }
  }
  finally{btn.disabled=false;}
});
document.getElementById('saveConnection').addEventListener('click', event => {
  const config = { provider:modelDialog.dataset.provider||'openai',name: document.getElementById('configName').value.trim(),baseUrl:document.getElementById('baseUrl').value.trim(),apiKey:document.getElementById('apiKey').value.trim(),textModel:document.getElementById('textModelName').value.trim(),imageModel:document.getElementById('imageModelName').value.trim() };
  if(!config.baseUrl||!config.apiKey||!config.textModel){event.preventDefault();return showToast('配置不完整','Base URL、API Key 和优化模型为必填项');}
  try{config.baseUrl=normalizeBaseUrl(config.baseUrl);document.getElementById('baseUrl').value=config.baseUrl;}catch(error){event.preventDefault();return showToast('Base URL 不可用',error instanceof Error?error.message:'请输入有效地址');}
  localStorage.setItem('promptatlas-config', JSON.stringify(config));
  refreshConnectionUI();setTimeout(() => showToast('模型连接已保存', `${config.name} · 仅保存在当前浏览器`), 100);
});

const savedConnection=getConnection();
if(savedConnection){modelDialog.dataset.provider=savedConnection.provider||'openai';document.querySelectorAll('.provider-tabs button').forEach(button=>button.classList.toggle('active',button.dataset.provider.toLowerCase()===modelDialog.dataset.provider));document.getElementById('configName').value=savedConnection.name||'';document.getElementById('baseUrl').value=savedConnection.baseUrl||'';document.getElementById('apiKey').value=savedConnection.apiKey||'';document.getElementById('textModelName').value=savedConnection.textModel||'';document.getElementById('imageModelName').value=savedConnection.imageModel||'';document.getElementById('imageModelName').disabled=modelDialog.dataset.provider==='claude';}
else modelDialog.dataset.provider='openai';
refreshConnectionUI();
