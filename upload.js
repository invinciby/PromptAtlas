(() => {
  const $ = id => document.getElementById(id);
  let picture = null, colors = [], pairs = [], draftTimer, cloudAvailable = false, searchTimer, cloudRequestId=0;
  const cloudQuery={page:1,pageSize:18,q:'',category:'',scope:'all'};
  let cloudPagination={page:1,totalPages:1,total:0};
  let cloudSummary={total:0,prompts:0,references:0,favorites:0};
  const categories = {'科研论文绘图':'论文绘图','实验结果绘图':'实验结果','项目答辩 / 基金':'项目答辩','知识学习故事图':'知识故事'};
  const frames = ['左右对照','上下流程','中心辐射','三角循环 + 中心目标','环形流程','横向时间轴','纵向时间轴','多面板网格','中心主体 + 周边要素','分层叙事','自由排版'];
  const dbReady = new Promise((resolve,reject) => {
    const request = indexedDB.open('promptatlas-library',1);
    request.onupgradeneeded = () => request.result.createObjectStore('assets',{keyPath:'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  async function persist(record) {
    const db = await dbReady;
    return new Promise((resolve,reject) => {
      const tx = db.transaction('assets','readwrite');
      tx.objectStore('assets').put(record);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    });
  }
  function setSyncStatus(state,message){const status=document.querySelector('.draft-state'),dot=document.createElement('i');status.dataset.syncState=state;status.replaceChildren(dot,document.createTextNode(` ${message}`));status.title=state==='error'?'点击可重新同步云端内容':'';}
  function updatePagination(){const nav=$('libraryPagination');if(!nav)return;nav.hidden=!cloudAvailable||cloudPagination.totalPages<=1;$('libraryPageState').textContent=`第 ${cloudPagination.page} / ${cloudPagination.totalPages} 页`;$('libraryPrev').disabled=cloudPagination.page<=1;$('libraryNext').disabled=cloudPagination.page>=cloudPagination.totalPages;$('libraryResultCount').textContent=`找到 ${cloudPagination.total} 条内容`;}
  async function loadCloudPairs() {
    const requestId=++cloudRequestId;
    setSyncStatus('syncing','正在与云端同步…');
    try {
      const params=new URLSearchParams({page:String(cloudQuery.page),pageSize:String(cloudQuery.pageSize),scope:cloudQuery.scope});if(cloudQuery.q)params.set('q',cloudQuery.q);if(cloudQuery.category)params.set('category',cloudQuery.category);
      const response = await fetch(`/api/pairs?${params}`, { headers: { Accept: 'application/json' },cache:'no-store' });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error(response.status===401?'请先登录后同步云端内容':'云端暂时不可用');
      const data = await response.json();
      if(requestId!==cloudRequestId)return true;
      cloudAvailable = true;
      document.querySelectorAll('#gallery [data-pair-id]').forEach(card=>card.remove());pairs=[];
      cloudPagination=data.pagination||{page:1,totalPages:1,total:0};cloudSummary=data.summary||cloudSummary;
      setSyncStatus('synced',`云端已同步 · ${new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}`);
      (data.items || []).slice().reverse().forEach(item => { pairs.push(item); renderPair(item); });
      updatePagination();refreshWorkspace();
      return true;
    } catch(error) {if(requestId!==cloudRequestId)return false;cloudAvailable=false;setSyncStatus('error',error instanceof Error?error.message:'云端同步失败 · 点击重试');$('libraryResultCount').textContent='当前显示本机内容';return false;}
  }
  async function saveCloudPair(pair) {
    const form = new FormData();
    form.append('image', pair.image, pair.image.name || 'prompt-image.png');
    for (const key of ['title', 'prompt', 'category', 'contentType', 'source', 'model', 'frame', 'visibility']) form.append(key, pair[key] || '');
    form.append('colors', JSON.stringify(pair.colors));
    const response = await fetch('/api/pairs', { method: 'POST', body: form });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || '云端上传失败');
    return data.item;
  }
  async function deleteCloudPair(id) {
    const response = await fetch(`/api/pairs/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Accept: 'application/json' } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || '云端删除失败');
  }
  async function updateCloudPair(id, changes) {
    const response = await fetch(`/api/pairs/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(changes)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || '可见范围更新失败');
    return data.item;
  }
  async function updateCloudPairVisibility(id, visibility) {return updateCloudPair(id,{visibility});}
  async function updateCloudFavorite(id, favorite) {
    const response = await fetch(`/api/favorites/${encodeURIComponent(id)}`, {
      method: favorite ? 'POST' : 'DELETE',
      headers: { Accept: 'application/json' }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || '收藏状态更新失败');
  }
  async function deleteLocalPair(id) {
    const db = await dbReady;
    return new Promise((resolve,reject) => {
      const tx = db.transaction('assets','readwrite');
      tx.objectStore('assets').delete(id);
      tx.oncomplete = resolve;tx.onerror = () => reject(tx.error);
    });
  }
  const choose = document.createElement('input'); choose.id='frameStructure';choose.name='frameStructure';choose.className='frame-select'; choose.setAttribute('aria-label','框架结构');choose.setAttribute('list','frameOptions');choose.placeholder='自动识别，或输入自定义框架';
  const frameOptions=document.createElement('datalist');frameOptions.id='frameOptions';frames.forEach(name=>frameOptions.append(new Option(name,name)));
  $('changeFrame').replaceWith(choose);
  choose.after(frameOptions);
  document.querySelector('.frame-thumb').textContent='▦';
  document.querySelector('.confidence').textContent='等待识别';
  $('frameName').textContent='等待读取图片框架';
  $('frameDesc').textContent='分析后会自动填写结构名称，也可以输入任意自定义框架。';
  choose.addEventListener('input',()=>{$('frameName').textContent=choose.value||'自定义框架';$('frameDesc').textContent='已采用手动编辑的框架名称。';document.querySelector('.confidence').textContent='手动确认';saveDraftSoon();});
  document.querySelector('.upload-title p').textContent='收藏 Prompt—图片对或论文参考图，自动提取配色与框架，也可随时手动修正。';
  document.querySelector('.draft-state').textContent='本机保存 · 无需上传到云端';
  document.querySelector('.drop-empty small').textContent='图片保存在当前浏览器；请上传需要提取配色的图片区域';
  document.querySelector('.mini-preview span').textContent='原图预览 · 配色来自整张图片';
  document.querySelector('.preview-tools button:last-child').remove();
  document.querySelector('.drop-empty button').addEventListener('click',event=>{event.preventDefault();$('imageUpload').click();});
  $('replaceImage').addEventListener('click',event=>{event.preventDefault();$('imageUpload').click();});
  function setPicture(blob) {
    if (picture?.url) URL.revokeObjectURL(picture.url);
    picture={blob,url:URL.createObjectURL(blob)};
    $('imagePreview').src=picture.url; $('analysisImage').src=picture.url;
    $('dropEmpty').hidden=true; $('imagePreviewWrap').hidden=false;
  }
  async function receive(file) {
    if (!file) return;
    if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>20*1024*1024) return showToast('图片不可用','请选择不超过 20MB 的 PNG、JPG 或 WEBP');
    try {
      const bitmap = await createImageBitmap(file); bitmap.close();
      setPicture(file); colors=[]; $('analysisResult').hidden=true;$('analysisPlaceholder').hidden=false;
      if (!$('pairTitle').value) $('pairTitle').value=file.name.replace(/\.[^.]+$/,'');
      saveDraftSoon();
      await analyze();
    } catch { showToast('无法读取图片','文件可能损坏，请换一张图片'); }
  }
  $('imageUpload').addEventListener('change',e=>receive(e.target.files[0]));
  ['dragenter','dragover'].forEach(name=>$('dropZone').addEventListener(name,e=>{e.preventDefault();$('dropZone').classList.add('dragging');}));
  ['dragleave','drop'].forEach(name=>$('dropZone').addEventListener(name,e=>{e.preventDefault();$('dropZone').classList.remove('dragging');}));
  $('dropZone').addEventListener('drop',e=>receive(e.dataTransfer.files[0]));
  $('uploadPrompt').maxLength=5000;
  const count=()=>$('uploadCharCount').textContent=`${$('uploadPrompt').value.length} / 5000`;
  ['uploadPrompt','pairTitle','pairModel','pairSource','pairVisibility'].forEach(id=>$(id).addEventListener('input',()=>{count();saveDraftSoon();}));
  function setContentType(type,persistDraft=true){
    const reference=type==='reference';
    document.querySelectorAll('[data-content-type]').forEach(button=>button.classList.toggle('active',button.dataset.contentType===type));
    document.querySelector('[data-upload-step="1"] small').textContent=reference?'参考图片':'图片与 Prompt';
    $('uploadPromptHeading').textContent=reference?'Prompt / 参考备注':'Prompt';
    $('uploadPromptRequired').textContent=reference?'可选':'必填';
    $('uploadPromptLabel').textContent=reference?'图片生成 Prompt 或参考备注':'图片生成 Prompt';
    $('uploadPromptHint').textContent=reference?'没有 Prompt 可以留空，也可记录值得借鉴的细节':'原始 Prompt 将完整保存';
    $('uploadPrompt').placeholder=reference?'可选：记录原始 Prompt，或说明你喜欢这张图的哪些设计。':'粘贴生成这张图片时使用的 Prompt。可以是中文或英文，无需重新整理。';
    $('pairModel').placeholder=reference?'可选：若已知，可记录图片使用的模型':'例如 GPT Image、Gemini Image';
    $('pastePrompt').hidden=reference;
    if(persistDraft)saveDraftSoon();
  }
  document.querySelectorAll('[data-content-type]').forEach(button=>button.addEventListener('click',()=>setContentType(button.dataset.contentType)));
  document.querySelectorAll('[data-pair-category]').forEach(button=>button.addEventListener('click',()=>{
    document.querySelectorAll('[data-pair-category]').forEach(item=>item.classList.toggle('active',item===button)); saveDraftSoon();
  }));
  $('pastePrompt').addEventListener('click',async()=>{try{$('uploadPrompt').value=(await navigator.clipboard.readText()).slice(0,5000);count();saveDraftSoon();}catch{showToast('请手动粘贴','点击 Prompt 输入框后使用粘贴快捷键');}});
  function record(id) {return {id,title:$('pairTitle').value.trim(),prompt:$('uploadPrompt').value.trim(),model:$('pairModel').value.trim(),source:$('pairSource').value.trim(),contentType:document.querySelector('[data-content-type].active').dataset.contentType,category:document.querySelector('[data-pair-category].active').dataset.pairCategory,image:picture?.blob,colors:[...colors],frame:choose.value,visibility:$('pairVisibility').value,ownedByCurrentUser:true,createdAt:Date.now()};}
  function saveDraftSoon(){clearTimeout(draftTimer);draftTimer=setTimeout(()=>persist(record('draft')).catch(()=>showToast('草稿未保存','浏览器存储不可用或空间不足')),600);}
  $('saveDraft').addEventListener('click',async()=>{try{await persist(record('draft'));showToast('草稿已保存','刷新页面后可以继续填写');}catch{showToast('保存失败','浏览器存储不可用或空间不足');}});
  function palette() {
    $('extractedPalette').replaceChildren();
    colors.forEach((color,index)=>{
      const label=document.createElement('label'),input=document.createElement('input'),swatch=document.createElement('i'),hex=document.createElement('small');
      label.style.setProperty('--c',color);input.type='color';input.name=`paletteColor${index+1}`;input.value=color;input.setAttribute('aria-label',`配色 ${index+1}`);hex.textContent=color.toUpperCase();
      input.addEventListener('input',()=>{colors[index]=input.value;label.style.setProperty('--c',input.value);hex.textContent=input.value.toUpperCase();saveDraftSoon();});
      label.append(input,swatch,hex);$('extractedPalette').append(label);
    });
    document.querySelector('.analysis-label em').textContent=`${colors.length} 色`;
  }
  async function extract(blob) {
    const bitmap=await createImageBitmap(blob),canvas=document.createElement('canvas');
    const ratio=Math.min(1,180/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data,bins=new Map();
    for(let i=0;i<data.length;i+=4){if(data[i+3]<128)continue;const key=[data[i]>>4,data[i+1]>>4,data[i+2]>>4].join(',');const bin=bins.get(key)||{n:0,r:0,g:0,b:0};bin.n++;bin.r+=data[i];bin.g+=data[i+1];bin.b+=data[i+2];bins.set(key,bin);}
    const candidates=[...bins.values()].map(bin=>{
      const rgb=[bin.r,bin.g,bin.b].map(v=>Math.round(v/bin.n));
      const max=Math.max(...rgb),min=Math.min(...rgb),chroma=max-min;
      return {rgb,n:bin.n,saturation:max===0?0:chroma/max,brightness:(max+min)/2};
    });
    const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
    const addDistinct=(target,list,limit,minDistance=42)=>{
      for(const item of list){
        if(target.every(rgb=>distance(rgb,item.rgb)>minDistance))target.push(item.rgb);
        if(target.length===limit)break;
      }
    };
    const selected=[];
    // 背景和文字等低饱和色最多占两个位置，避免灰阶淹没面积较小的强调色。
    const neutrals=candidates.filter(c=>c.saturation<.16).sort((a,b)=>b.n-a.n);
    addDistinct(selected,neutrals,2,55);
    // 彩色候选同时考虑像素量与饱和度，橙色、红色等小面积视觉焦点也能入选。
    const chromatic=candidates.filter(c=>c.saturation>=.16&&c.n>=2).sort((a,b)=>
      Math.sqrt(b.n)*(.45+b.saturation*3)-Math.sqrt(a.n)*(.45+a.saturation*3)
    );
    addDistinct(selected,chromatic,6,55);
    // 对低饱和图片，用占比最高的颜色补足结果。
    addDistinct(selected,candidates.sort((a,b)=>b.n-a.n),6,34);
    return selected.map(rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''));
  }
  async function inferFrame(blob) {
    const bitmap=await createImageBitmap(blob),canvas=document.createElement('canvas');
    const ratio=Math.min(1,150/Math.max(bitmap.width,bitmap.height));canvas.width=Math.max(9,Math.round(bitmap.width*ratio));canvas.height=Math.max(9,Math.round(bitmap.height*ratio));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data,w=canvas.width,h=canvas.height;
    const border=[];
    for(let x=0;x<w;x+=Math.max(1,Math.floor(w/30))){for(const y of [0,h-1]){const i=(y*w+x)*4;border.push([pixels[i],pixels[i+1],pixels[i+2]]);}}
    for(let y=0;y<h;y+=Math.max(1,Math.floor(h/30))){for(const x of [0,w-1]){const i=(y*w+x)*4;border.push([pixels[i],pixels[i+1],pixels[i+2]]);}}
    const bg=[0,1,2].map(channel=>border.reduce((sum,p)=>sum+p[channel],0)/border.length);
    const cells=Array(9).fill(0),totals=Array(9).fill(0),distance=(r,g,b)=>Math.hypot(r-bg[0],g-bg[1],b-bg[2]);
    for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){const cell=Math.min(2,Math.floor(y*3/h))*3+Math.min(2,Math.floor(x*3/w)),i=(y*w+x)*4;totals[cell]++;if(pixels[i+3]>100&&distance(pixels[i],pixels[i+1],pixels[i+2])>42)cells[cell]++;}
    const d=cells.map((n,i)=>n/Math.max(1,totals[i])),avg=d.reduce((a,b)=>a+b,0)/9;
    const rows=[(d[0]+d[1]+d[2])/3,(d[3]+d[4]+d[5])/3,(d[6]+d[7]+d[8])/3];
    const cols=[(d[0]+d[3]+d[6])/3,(d[1]+d[4]+d[7])/3,(d[2]+d[5]+d[8])/3];
    const active=d.filter(v=>v>Math.max(.07,avg*.75)).length,outer=(d[1]+d[3]+d[5]+d[7])/4;
    let result;
    if(d[4]>Math.max(.13,avg*1.35)&&outer>avg*.65)result=['中心主体 + 周边要素','主体集中在画面中央，外围分布多个说明或关联要素。',Math.min(93,Math.round(72+d[4]*30))];
    else if(active>=6&&Math.max(...d)-Math.min(...d)<.24)result=['多面板网格','内容较均匀地分布在多个区域，接近网格或多面板结构。',82];
    else if(w/h>1.65&&cols[0]>.06&&cols[2]>.06)result=['横向时间轴','信息沿水平方向展开，适合流程、阶段或时间顺序。',79];
    else if(h/w>1.35&&rows[0]>.06&&rows[2]>.06)result=['纵向时间轴','信息沿垂直方向展开，适合逐层推进的流程。',79];
    else if(cols[0]>cols[1]*1.18&&cols[2]>cols[1]*1.18)result=['左右对照','主要内容分别位于左右两侧，中部用于连接或对照。',81];
    else if(rows[0]>rows[1]*1.16&&rows[2]>rows[1]*1.16)result=['上下流程','主要内容上下分布，呈纵向传递或对照关系。',78];
    else if(d[4]>avg*1.2)result=['中心辐射','视觉重心位于中央，信息围绕中心组织。',76];
    else if(rows[2]>rows[0]*1.3)result=['分层叙事','画面按层次组织，底部承载较多总结或基础信息。',73];
    else result=['自由排版','未检测到稳定的预设结构，已保留为可自由命名的版式。',64];
    return {name:result[0],desc:result[1],confidence:result[2]};
  }
  async function analyze() {
    if(!picture)return showToast('请先选择图片','添加一张图片后提取配色');
    $('analyzeBtn').disabled=true;$('analysisPlaceholder').hidden=true;$('analysisResult').hidden=true;$('analysisLoading').hidden=false;
    $('analysisStatus').textContent='正在提取配色并读取版面分布';
    try{const analysis=await Promise.all([extract(picture.blob),inferFrame(picture.blob)]);colors=analysis[0];if(!colors.length)throw new Error('empty');const frame=analysis[1];choose.value=frame.name;$('frameName').textContent=frame.name;$('frameDesc').textContent=frame.desc;document.querySelector('.confidence').textContent=`${frame.confidence}% 本地识别 · 可修改`;palette();$('analysisResult').hidden=false;document.querySelectorAll('[data-upload-step]').forEach(el=>el.classList.toggle('active',el.dataset.uploadStep==='2'));saveDraftSoon();}
    catch{showToast('未能完成图片分析','请检查图片内容后重新选择');$('analysisPlaceholder').hidden=false;}
    finally{$('analysisLoading').hidden=true;$('analyzeBtn').disabled=false;}
  }
  $('analyzeBtn').addEventListener('click',analyze);$('reanalyze').addEventListener('click',analyze);
  const detail=document.createElement('dialog');detail.className='pair-detail';document.body.append(detail);
  function pairImageUrl(pair){ return pair.imageUrl || URL.createObjectURL(pair.image); }
  function refreshWorkspace() {
    const ownedPairs=pairs.filter(pair=>pair.ownedByCurrentUser!==false),favoritePairs=pairs.filter(pair=>pair.favorite),generationTotal=Number(window.generationFavoriteCount||0),total=1+(cloudAvailable?cloudSummary.total:ownedPairs.length)+generationTotal,promptTotal=1+(cloudAvailable?cloudSummary.prompts:ownedPairs.filter(pair=>pair.contentType!=='reference').length)+generationTotal;
    $('workspaceTotal').textContent=String(total);$('workspacePrompts').textContent=String(promptTotal);$('workspaceImages').textContent=String(total);
    $('workspaceFavoritesCount').textContent=String((cloudAvailable?cloudSummary.favorites:favoritePairs.length)+generationTotal);
    const list=$('workspaceList');list.querySelectorAll('[data-pair-row]').forEach(row=>row.remove());
    ownedPairs.slice().reverse().slice(0,12).forEach(pair=>{
      const row=document.createElement('div'),thumb=document.createElement('span'),copy=document.createElement('p'),title=document.createElement('b'),meta=document.createElement('small'),badge=document.createElement('em');
      row.dataset.pairRow=pair.id;thumb.className=`project-thumb teal${pair.contentType==='reference'?' reference-thumb':''}`;thumb.textContent=pair.contentType==='reference'?'⌑':'▧';title.textContent=pair.title;meta.textContent=pair.contentType==='reference'?`论文参考图 · ${pair.frame}${pair.source?` · ${pair.source}`:''}`:`${pair.category} · ${pair.frame} · ${pair.model||'模型未填写'}`;badge.textContent=pair.visibility==='public'?'公开可见':'仅自己可见';
      copy.append(title,meta);row.append(thumb,copy,badge);row.tabIndex=0;row.setAttribute('role','button');row.onclick=()=>showPair(pair);row.onkeydown=event=>{if(event.key==='Enter')showPair(pair);};list.prepend(row);
    });
    const favorites=$('workspaceFavorites');favorites.querySelectorAll('[data-favorite-row]').forEach(row=>row.remove());favorites.querySelector('[data-favorites-empty]').hidden=favoritePairs.length>0;
    favoritePairs.slice().reverse().forEach(pair=>{
      const row=document.createElement('div'),thumb=document.createElement('span'),copy=document.createElement('p'),title=document.createElement('b'),meta=document.createElement('small'),remove=document.createElement('button');
      row.dataset.favoriteRow=pair.id;thumb.className='project-thumb favorite-thumb';thumb.textContent='♥';title.textContent=pair.title;meta.textContent=`${pair.contentType==='reference'?'论文参考图':pair.category} · ${pair.frame}`;remove.type='button';remove.className='favorite-remove';remove.textContent='取消收藏';remove.onclick=event=>{event.stopPropagation();setPairFavorite(pair,false);};copy.append(title,meta);row.append(thumb,copy,remove);row.tabIndex=0;row.setAttribute('role','button');row.onclick=()=>showPair(pair);row.onkeydown=event=>{if(event.key==='Enter')showPair(pair);};favorites.prepend(row);
    });
  }
  async function deletePair(pair) {
    if(pair.ownedByCurrentUser===false)return showToast('无法删除','共享内容只能由上传者删除');
    if(!window.confirm(`确定删除“${pair.title}”吗？\n\n图片、${pair.contentType==='reference'?'参考信息':'Prompt'}、配色和框架信息都会被删除，此操作无法撤销。`))return;
    const button=detail.querySelector('.danger-btn');if(button){button.disabled=true;button.textContent='正在删除…';}
    try{
      if(cloudAvailable)await deleteCloudPair(pair.id);else await deleteLocalPair(pair.id);
      pairs=pairs.filter(item=>item.id!==pair.id);
      if(cloudAvailable){cloudSummary.total=Math.max(0,cloudSummary.total-1);if(pair.contentType==='prompt_pair')cloudSummary.prompts=Math.max(0,cloudSummary.prompts-1);if(pair.favorite)cloudSummary.favorites=Math.max(0,cloudSummary.favorites-1);cloudPagination.total=Math.max(0,cloudPagination.total-1);}
      document.querySelector(`[data-pair-id="${CSS.escape(pair.id)}"]`)?.remove();
      refreshWorkspace();
      detail.close();
      showToast('内容已删除',pair.contentType==='reference'?'论文参考图已从内容库移除':'图片和对应 Prompt 已从内容库移除');
    }catch(error){showToast('删除失败',error instanceof Error?error.message:'请稍后重试');if(button){button.disabled=false;button.textContent='删除内容';}}
  }
  async function setPairVisibility(pair,next) {
    if(pair.ownedByCurrentUser===false)return;
    const previous=pair.visibility==='public'?'public':'private',select=detail.querySelector('[data-visibility-select]');if(select)select.disabled=true;
    try{
      if(cloudAvailable)await updateCloudPairVisibility(pair.id,next);else{pair.visibility=next;await persist(pair);}
      pair.visibility=next;
      const badge=document.querySelector(`[data-pair-id="${CSS.escape(pair.id)}"] .visibility-badge`);
      if(badge){badge.className=`visibility-badge ${next}`;badge.textContent=next==='public'?'公开可见':'仅自己可见';}
      refreshWorkspace();showToast('可见范围已更新',next==='public'?'其他已登录用户现在可以查看和复用':'此内容现在仅你自己可见');
    }catch(error){if(select)select.value=previous;showToast('更新失败',error instanceof Error?error.message:'请稍后重试');}
    finally{if(select)select.disabled=false;}
  }
  async function setPairFavorite(pair,next) {
    const previous=Boolean(pair.favorite),buttons=document.querySelectorAll(`[data-favorite-id="${CSS.escape(pair.id)}"]`);buttons.forEach(button=>button.disabled=true);
    try{
      if(cloudAvailable)await updateCloudFavorite(pair.id,next);else{pair.favorite=next;await persist(pair);}
      pair.favorite=next;document.querySelectorAll(`[data-favorite-id="${CSS.escape(pair.id)}"]`).forEach(button=>{button.classList.toggle('active',next);button.textContent=next?'♥':'♡';button.setAttribute('aria-label',next?`取消收藏 ${pair.title}`:`收藏 ${pair.title}`);});
      refreshWorkspace();showToast(next?'已加入收藏':'已取消收藏',next?'可以在“我的工作台”快速找到':'已从个人收藏中移除');
    }catch(error){pair.favorite=previous;showToast('收藏失败',error instanceof Error?error.message:'请稍后重试');}
    finally{document.querySelectorAll(`[data-favorite-id="${CSS.escape(pair.id)}"]`).forEach(button=>button.disabled=false);}
  }
  function pairLabPrompt(pair){
    if(pair.prompt)return `${pair.prompt}\n配色：${pair.colors.join('、')}\n框架：${pair.frame}`;
    return `参考这张论文图的视觉语言生成一张新的科研图。${pair.source?`\n来源：${pair.source}`:''}\n配色：${pair.colors.join('、')}\n框架：${pair.frame}`;
  }
  function editPair(pair){
    if(pair.ownedByCurrentUser===false)return showToast('无法编辑','共享内容只能由上传者修改');
    const dialog=document.createElement('dialog'),form=document.createElement('form'),heading=document.createElement('h2'),grid=document.createElement('div'),actions=document.createElement('div');dialog.className='pair-edit-dialog';form.method='dialog';heading.textContent='编辑内容信息';grid.className='pair-edit-grid';actions.className='detail-controls';
    const field=(label,value,type='input')=>{const wrap=document.createElement('label'),name=document.createElement('span'),control=type==='textarea'?document.createElement('textarea'):document.createElement('input');name.textContent=label;control.value=value||'';wrap.append(name,control);grid.append(wrap);return control;};
    const title=field('标题',pair.title),prompt=field(pair.contentType==='reference'?'Prompt / 参考备注':'生成 Prompt',pair.prompt,'textarea'),model=field('生成模型',pair.model),source=field('来源论文 / DOI / 链接',pair.source),frame=field('框架结构',pair.frame);
    title.maxLength=160;prompt.maxLength=5000;model.maxLength=120;source.maxLength=800;frame.maxLength=120;
    const categoryWrap=document.createElement('label'),categoryLabel=document.createElement('span'),category=document.createElement('select');categoryLabel.textContent='所属分类';Object.keys(categories).forEach(value=>category.append(new Option(value,value)));category.value=pair.category;categoryWrap.append(categoryLabel,category);grid.append(categoryWrap);
    const visibilityWrap=document.createElement('label'),visibilityLabel=document.createElement('span'),visibility=document.createElement('select');visibilityLabel.textContent='可见范围';visibility.append(new Option('仅自己可见','private'),new Option('公开可见','public'));visibility.value=pair.visibility;visibilityWrap.append(visibilityLabel,visibility);grid.append(visibilityWrap);
    const paletteWrap=document.createElement('fieldset'),legend=document.createElement('legend'),palette=document.createElement('div');legend.textContent='配图颜色';palette.className='edit-palette';pair.colors.forEach((color,index)=>{const input=document.createElement('input');input.type='color';input.value=color;input.setAttribute('aria-label',`配色 ${index+1}`);palette.append(input);});paletteWrap.append(legend,palette);grid.append(paletteWrap);
    const cancel=document.createElement('button'),save=document.createElement('button');cancel.type='button';cancel.className='secondary-btn';cancel.textContent='取消';cancel.onclick=()=>dialog.close();save.type='button';save.className='primary-btn';save.textContent='保存修改';save.onclick=async()=>{const changes={title:title.value.trim(),prompt:prompt.value.trim(),model:model.value.trim(),source:source.value.trim(),frame:frame.value.trim(),category:category.value,visibility:visibility.value,contentType:pair.contentType,colors:[...palette.querySelectorAll('input')].map(input=>input.value)};if(!changes.title||!changes.frame||(pair.contentType==='prompt_pair'&&!changes.prompt))return showToast('请补齐必填内容','标题、框架和 Prompt 不能为空');save.disabled=true;save.textContent='正在保存…';try{const updated=cloudAvailable?await updateCloudPair(pair.id,changes):(Object.assign(pair,changes),await persist(pair),changes);Object.assign(pair,changes,updated||{});document.querySelector(`[data-pair-id="${CSS.escape(pair.id)}"]`)?.remove();renderPair(pair);dialog.close();detail.close();showToast('内容已更新','标题、Prompt、分类与分析信息已保存');}catch(error){showToast('更新失败',error instanceof Error?error.message:'请稍后重试');save.disabled=false;save.textContent='保存修改';}};
    actions.append(cancel,save);form.append(heading,grid,actions);dialog.append(form);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
  }
  function showPair(pair){
    detail.replaceChildren();const header=document.createElement('header'),headingWrap=document.createElement('div'),eyebrow=document.createElement('span'),heading=document.createElement('h2'),headerActions=document.createElement('div'),favoriteTop=document.createElement('button'),closeTop=document.createElement('button'),content=document.createElement('div'),visual=document.createElement('section'),imgWrap=document.createElement('div'),img=document.createElement('img'),paletteBlock=document.createElement('div'),paletteLabel=document.createElement('b'),swatches=document.createElement('div'),info=document.createElement('section'),facts=document.createElement('div'),visibilityEditor=document.createElement('div'),promptBlock=document.createElement('section'),promptHead=document.createElement('div'),promptLabel=document.createElement('b'),copyPrompt=document.createElement('button'),prompt=document.createElement('pre'),actions=document.createElement('div');
    header.className='pair-detail-header';headingWrap.className='pair-title-wrap';eyebrow.className='pair-eyebrow';eyebrow.textContent=pair.contentType==='reference'?'PAPER FIGURE REFERENCE':pair.ownedByCurrentUser===false?'COMMUNITY RESOURCE':'PROMPT · IMAGE PAIR';heading.textContent=pair.title;headerActions.className='pair-header-actions';favoriteTop.type='button';favoriteTop.className=`pair-favorite${pair.favorite?' active':''}`;favoriteTop.dataset.favoriteId=pair.id;favoriteTop.setAttribute('aria-label',pair.favorite?`取消收藏 ${pair.title}`:`收藏 ${pair.title}`);favoriteTop.textContent=pair.favorite?'♥':'♡';favoriteTop.onclick=()=>setPairFavorite(pair,!pair.favorite);closeTop.className='pair-close';closeTop.type='button';closeTop.setAttribute('aria-label','关闭详情');closeTop.textContent='×';closeTop.onclick=()=>detail.close();headingWrap.append(eyebrow,heading);headerActions.append(favoriteTop,closeTop);header.append(headingWrap,headerActions);
    content.className='pair-detail-content';visual.className='pair-visual';imgWrap.className='pair-image-stage';img.src=pairImageUrl(pair);img.alt=pair.title;imgWrap.append(img);paletteBlock.className='pair-palette-block';paletteLabel.textContent='提取配色';swatches.className='pair-swatches';pair.colors.forEach(c=>{const i=document.createElement('i');i.style.background=c;i.title=c;i.setAttribute('aria-label',c);swatches.append(i);});paletteBlock.append(paletteLabel,swatches);visual.append(imgWrap,paletteBlock);
    info.className='pair-information';facts.className='pair-facts';const factItems=pair.contentType==='reference'?[['分类',pair.category],['框架',pair.frame],['来源',pair.source||'未填写']]:[['分类',pair.category],['框架',pair.frame],['模型',pair.model||'未填写']];for(const [label,value] of factItems){const item=document.createElement('div'),small=document.createElement('small'),b=document.createElement('b');small.textContent=label;b.textContent=value;b.title=value;item.append(small,b);facts.append(item);}
    visibilityEditor.className='detail-visibility';const visibilityCopy=document.createElement('span'),visibilityTitle=document.createElement('b'),visibilityHelp=document.createElement('small');visibilityTitle.textContent='可见范围';visibilityHelp.textContent=pair.ownedByCurrentUser===false?'此内容由其他用户公开共享':'修改后立即生效';visibilityCopy.append(visibilityTitle,visibilityHelp);visibilityEditor.append(visibilityCopy);
    if(pair.ownedByCurrentUser!==false){const select=document.createElement('select');select.dataset.visibilitySelect='true';select.setAttribute('aria-label','修改可见范围');select.append(new Option('仅自己可见','private'),new Option('公开可见','public'));select.value=pair.visibility==='public'?'public':'private';select.onchange=()=>setPairVisibility(pair,select.value);visibilityEditor.append(select);}else{const badge=document.createElement('em');badge.textContent='公开可见';visibilityEditor.append(badge);}
    promptBlock.className=`pair-prompt-block${pair.prompt?'':' empty'}`;promptHead.className='pair-prompt-head';promptLabel.textContent=pair.contentType==='reference'?'Prompt / 参考备注':'生成 Prompt';promptHead.append(promptLabel);if(pair.prompt){copyPrompt.type='button';copyPrompt.className='text-btn';copyPrompt.textContent='复制 Prompt';copyPrompt.onclick=async()=>{try{await navigator.clipboard.writeText(pair.prompt);showToast('已复制 Prompt');}catch{showToast('请手动复制','选中 Prompt 文字进行复制');}};promptHead.append(copyPrompt);}prompt.textContent=pair.prompt||'这张论文参考图没有保存 Prompt。可以直接借鉴它的配色和框架。';promptBlock.append(promptHead,prompt);
    actions.className='detail-controls';const controls=[];if(pair.ownedByCurrentUser!==false){controls.push(['删除内容',()=>deletePair(pair),'delete']);controls.push(['编辑信息',()=>editPair(pair),'edit']);}controls.push([pair.contentType==='reference'?'基于此图尝试':'基于此案例尝试',()=>{$('labPrompt').value=pairLabPrompt(pair);detail.close();openView('lab');},'primary']);
    for(const [label,handler,kind] of controls){const b=document.createElement('button');b.className=kind==='delete'?'secondary-btn danger-btn':'secondary-btn';b.textContent=label;b.onclick=handler;actions.append(b);}
    const tryButton=actions.lastElementChild;if(tryButton)tryButton.className='primary-btn';info.append(facts,visibilityEditor,promptBlock,actions);content.append(visual,info);detail.append(header,content);detail.onclose=()=>{if(img.src.startsWith('blob:'))URL.revokeObjectURL(img.src);};detail.showModal();
  }
  function renderPair(pair){
    if(document.querySelector(`[data-pair-id="${CSS.escape(pair.id)}"]`))return;
    const card=document.createElement('article');card.className='gallery-card';card.dataset.category=categories[pair.category];card.dataset.title=pair.title;card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`查看 ${pair.title}`);
    card.dataset.pairId=pair.id;const img=document.createElement('img');img.className='pair-cover';img.src=pairImageUrl(pair);img.alt=pair.title;
    const body=document.createElement('div');body.className='card-body';const favorite=document.createElement('button');favorite.type='button';favorite.className=`card-favorite${pair.favorite?' active':''}`;favorite.dataset.favoriteId=pair.id;favorite.setAttribute('aria-label',pair.favorite?`取消收藏 ${pair.title}`:`收藏 ${pair.title}`);favorite.textContent=pair.favorite?'♥':'♡';favorite.onclick=event=>{event.stopPropagation();setPairFavorite(pair,!pair.favorite);};const tag=document.createElement('div');tag.className='tags';const t=document.createElement('span'),visibility=document.createElement('span');t.textContent=pair.category;tag.append(t);if(pair.contentType==='reference'){const reference=document.createElement('span');reference.className='reference-badge';reference.textContent='论文参考图';tag.append(reference);}visibility.className=`visibility-badge ${pair.visibility==='public'?'public':'private'}`;visibility.textContent=pair.visibility==='public'?(pair.ownedByCurrentUser===false?'他人共享':'公开可见'):'仅自己可见';tag.append(visibility);
    const title=document.createElement('h3');title.textContent=pair.title;const desc=document.createElement('p');desc.textContent=pair.contentType==='reference'?(pair.source||pair.frame):pair.frame;const sw=document.createElement('div');sw.className='pair-swatches';pair.colors.forEach(c=>{const i=document.createElement('i');i.style.background=c;i.title=c;sw.append(i);});body.append(tag,title,desc,sw);card.append(img,favorite,body);card.onclick=()=>showPair(pair);card.onkeydown=e=>{if(e.key==='Enter')showPair(pair);};$('gallery').prepend(card);
    refreshWorkspace();
  }
  $('savePair').addEventListener('click',async()=>{
    const contentType=document.querySelector('[data-content-type].active').dataset.contentType;
    if(!picture||!$('pairTitle').value.trim())return showToast('请补齐必填内容','图片和标题均需要填写');
    if(contentType==='prompt_pair'&&!$('uploadPrompt').value.trim())return showToast('请填写 Prompt','Prompt—图片对需要保存生成图片时使用的 Prompt');
    if(!choose.value.trim())return showToast('请确认框架','可使用自动识别结果，也可以输入自定义结构');
    const pair=record(crypto.randomUUID());$('savePair').disabled=true;clearTimeout(draftTimer);
    try{
      const saved=cloudAvailable?await saveCloudPair(pair):(await persist(pair),pair);
      search.value='';cloudQuery.q='';cloudQuery.category='';cloudQuery.scope='all';cloudQuery.page=1;$('libraryScope').value='all';document.querySelectorAll('.filter-pills [data-filter]').forEach(button=>button.classList.toggle('active',button.dataset.filter==='全部'));document.querySelectorAll('.gallery-card').forEach(card=>card.classList.remove('hidden'));
      if(cloudAvailable)await loadCloudPairs();else{pairs.push(saved);renderPair(saved);}openView('discover');
      showToast(contentType==='reference'?'论文参考图已收藏':'Prompt—图片对已保存',cloudAvailable?'图片与内容已上传到云端':'已加入本机内容库，点击卡片查看详情');
    }
    catch(error){showToast('保存失败',error instanceof Error?error.message:'请稍后重试');}finally{$('savePair').disabled=false;}
  });
  dbReady.then(db=>new Promise((resolve,reject)=>{const r=db.transaction('assets').objectStore('assets').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);})).then(async records=>{
    const usingCloud=await loadCloudPairs();
    if(!usingCloud)records.filter(r=>r.id!=='draft').sort((a,b)=>a.createdAt-b.createdAt).forEach(r=>{pairs.push(r);renderPair(r);});
    const draft=records.find(r=>r.id==='draft');if(!draft){refreshWorkspace();return;}
    $('pairTitle').value=draft.title||'';$('uploadPrompt').value=draft.prompt||'';$('pairModel').value=draft.model||'';$('pairSource').value=draft.source||'';$('pairVisibility').value=draft.visibility==='public'?'public':'private';setContentType(draft.contentType==='reference'?'reference':'prompt_pair',false);count();
    document.querySelectorAll('[data-pair-category]').forEach(b=>b.classList.toggle('active',b.dataset.pairCategory===draft.category));
    if(draft.image)setPicture(draft.image);choose.value=draft.frame||'';colors=draft.colors||[];
    if(colors.length){palette();$('analysisPlaceholder').hidden=true;$('analysisResult').hidden=false;$('frameName').textContent=choose.value;}refreshWorkspace();
  }).catch(()=>showToast('本地存储不可用','可体验上传和配色分析，保存需要允许浏览器存储'));
  const modelContext=document.modelContext;
  if(modelContext?.registerTool){
    modelContext.registerTool({
      name:'list_prompt_image_pairs',title:'查看图片内容库',
      description:'列出当前内容库中的 Prompt—图片对和论文参考图，以及分类、来源、模型、配色和框架。',
      inputSchema:{type:'object',properties:{category:{type:'string'}},additionalProperties:false},
      annotations:{readOnlyHint:true,untrustedContentHint:true},
      execute:({category}={})=>({items:pairs.filter(pair=>!category||pair.category===category).map(({id,title,category:modelCategory,contentType,source,model,frame,colors,visibility,ownedByCurrentUser,favorite})=>({id,title,category:modelCategory,contentType,source,model,frame,colors,visibility,ownedByCurrentUser,favorite}))})
    });
    modelContext.registerTool({
      name:'open_prompt_image_upload',title:'打开内容上传',
      description:'打开新建 Prompt—图片对或论文参考图的上传界面。',
      inputSchema:{type:'object',properties:{},additionalProperties:false},
      annotations:{readOnlyHint:false,untrustedContentHint:false},
      execute:()=>{openView('upload');return {status:'ready'};}
    });
  }
  window.addEventListener('generation-favorites-changed',event=>{window.generationFavoriteCount=Number(event.detail?.count||0);refreshWorkspace();});
  window.addEventListener('promptatlas-search-changed',event=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{cloudQuery.q=event.detail?.query||'';cloudQuery.page=1;if(cloudAvailable)loadCloudPairs();},350);});
  window.addEventListener('promptatlas-filter-changed',event=>{const selected=event.detail?.category||'全部';cloudQuery.category=Object.keys(categories).find(key=>categories[key]===selected)||'';cloudQuery.page=1;if(cloudAvailable)loadCloudPairs();});
  $('libraryScope').addEventListener('change',()=>{cloudQuery.scope=$('libraryScope').value;cloudQuery.page=1;loadCloudPairs();});
  $('libraryPrev').addEventListener('click',()=>{if(cloudQuery.page>1){cloudQuery.page--;loadCloudPairs();}});
  $('libraryNext').addEventListener('click',()=>{if(cloudQuery.page<cloudPagination.totalPages){cloudQuery.page++;loadCloudPairs();}});
  document.querySelector('.draft-state').addEventListener('click',()=>{if(document.querySelector('.draft-state').dataset.syncState==='error')loadCloudPairs();});
  window.addEventListener('online',()=>loadCloudPairs());window.addEventListener('offline',()=>setSyncStatus('error','当前离线 · 草稿仍保存在本机'));
  window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(views.some(v=>v.id===name)&&!$(name).classList.contains('active'))openView(name);});
})();
