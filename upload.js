(() => {
  const $ = id => document.getElementById(id);
  let picture = null, colors = [], pairs = [], draftTimer, cloudAvailable = false;
  const categories = {'科研论文绘图':'论文绘图','实验结果绘图':'实验结果','项目答辩 / 基金':'项目答辩','知识学习故事图':'知识故事'};
  const frames = ['待选择','左右对照','上下流程','中心辐射','三角循环 + 中心目标','环形流程','时间轴','多面板网格','中心主体 + 周边要素','自由排版'];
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
  async function loadCloudPairs() {
    try {
      const response = await fetch('/api/pairs', { headers: { Accept: 'application/json' } });
      if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return false;
      const data = await response.json();
      cloudAvailable = true;
      document.querySelector('.draft-state').textContent = '图片与内容保存至云端';
      (data.items || []).slice().reverse().forEach(item => { pairs.push(item); renderPair(item); });
      return true;
    } catch { return false; }
  }
  async function saveCloudPair(pair) {
    const form = new FormData();
    form.append('image', pair.image, pair.image.name || 'prompt-image.png');
    for (const key of ['title', 'prompt', 'category', 'model', 'frame']) form.append(key, pair[key] || '');
    form.append('colors', JSON.stringify(pair.colors));
    const response = await fetch('/api/pairs', { method: 'POST', body: form });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || '云端上传失败');
    return data.item;
  }
  const choose = document.createElement('select'); choose.className='frame-select'; choose.setAttribute('aria-label','框架结构');
  frames.forEach(name=>choose.add(new Option(name,name)));
  $('changeFrame').replaceWith(choose);
  document.querySelector('.frame-thumb').textContent='▦';
  document.querySelector('.confidence').textContent='手动确认';
  $('frameName').textContent='选择图片的整体框架';
  $('frameDesc').textContent='当前未连接识图模型，请从下方选择最接近的框架。';
  choose.addEventListener('change',()=>{$('frameName').textContent=choose.value;saveDraftSoon();});
  document.querySelector('.upload-title p').textContent='收藏图片和生成它的 Prompt，提取配色、选择框架，方便下次查找与复用。';
  document.querySelector('.draft-state').textContent='本机保存 · 无需上传到云端';
  document.querySelector('.drop-empty small').textContent='图片保存在当前浏览器；请上传需要提取配色的图片区域';
  document.querySelector('.mini-preview span').textContent='原图预览 · 配色来自整张图片';
  document.querySelector('.visibility-row').hidden=true;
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
    } catch { showToast('无法读取图片','文件可能损坏，请换一张图片'); }
  }
  $('imageUpload').addEventListener('change',e=>receive(e.target.files[0]));
  ['dragenter','dragover'].forEach(name=>$('dropZone').addEventListener(name,e=>{e.preventDefault();$('dropZone').classList.add('dragging');}));
  ['dragleave','drop'].forEach(name=>$('dropZone').addEventListener(name,e=>{e.preventDefault();$('dropZone').classList.remove('dragging');}));
  $('dropZone').addEventListener('drop',e=>receive(e.dataTransfer.files[0]));
  $('uploadPrompt').maxLength=5000;
  const count=()=>$('uploadCharCount').textContent=`${$('uploadPrompt').value.length} / 5000`;
  ['uploadPrompt','pairTitle','pairModel'].forEach(id=>$(id).addEventListener('input',()=>{count();saveDraftSoon();}));
  document.querySelectorAll('[data-pair-category]').forEach(button=>button.addEventListener('click',()=>{
    document.querySelectorAll('[data-pair-category]').forEach(item=>item.classList.toggle('active',item===button)); saveDraftSoon();
  }));
  $('pastePrompt').addEventListener('click',async()=>{try{$('uploadPrompt').value=(await navigator.clipboard.readText()).slice(0,5000);count();saveDraftSoon();}catch{showToast('请手动粘贴','点击 Prompt 输入框后使用粘贴快捷键');}});
  function record(id) {return {id,title:$('pairTitle').value.trim(),prompt:$('uploadPrompt').value.trim(),model:$('pairModel').value.trim(),category:document.querySelector('[data-pair-category].active').dataset.pairCategory,image:picture?.blob,colors:[...colors],frame:choose.value,createdAt:Date.now()};}
  function saveDraftSoon(){clearTimeout(draftTimer);draftTimer=setTimeout(()=>persist(record('draft')).catch(()=>showToast('草稿未保存','浏览器存储不可用或空间不足')),600);}
  $('saveDraft').addEventListener('click',async()=>{try{await persist(record('draft'));showToast('草稿已保存','刷新页面后可以继续填写');}catch{showToast('保存失败','浏览器存储不可用或空间不足');}});
  function palette() {
    $('extractedPalette').replaceChildren();
    colors.forEach((color,index)=>{
      const label=document.createElement('label'),input=document.createElement('input'),swatch=document.createElement('i'),hex=document.createElement('small');
      label.style.setProperty('--c',color);input.type='color';input.value=color;input.setAttribute('aria-label',`配色 ${index+1}`);hex.textContent=color.toUpperCase();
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
  async function analyze() {
    if(!picture)return showToast('请先选择图片','添加一张图片后提取配色');
    $('analyzeBtn').disabled=true;$('analysisPlaceholder').hidden=true;$('analysisResult').hidden=true;$('analysisLoading').hidden=false;
    $('analysisStatus').textContent='从图片像素中提取主要颜色';
    try{colors=await extract(picture.blob);if(!colors.length)throw new Error('empty');palette();$('analysisResult').hidden=false;document.querySelectorAll('[data-upload-step]').forEach(el=>el.classList.toggle('active',el.dataset.uploadStep==='2'));saveDraftSoon();}
    catch{showToast('未能提取配色','请检查图片内容后重新选择');$('analysisPlaceholder').hidden=false;}
    finally{$('analysisLoading').hidden=true;$('analyzeBtn').disabled=false;}
  }
  $('analyzeBtn').addEventListener('click',analyze);$('reanalyze').addEventListener('click',analyze);
  const detail=document.createElement('dialog');detail.className='pair-detail';document.body.append(detail);
  function pairImageUrl(pair){ return pair.imageUrl || URL.createObjectURL(pair.image); }
  function showPair(pair){
    detail.replaceChildren();const heading=document.createElement('h2'),img=document.createElement('img'),prompt=document.createElement('pre'),meta=document.createElement('p'),swatches=document.createElement('div'),actions=document.createElement('div');
    heading.textContent=pair.title;img.src=pairImageUrl(pair);img.alt=pair.title;prompt.textContent=pair.prompt;meta.textContent=`${pair.category} · ${pair.frame} · ${pair.model||'模型未填写'}`;swatches.className='pair-swatches';pair.colors.forEach(c=>{const i=document.createElement('i');i.style.background=c;i.title=c;swatches.append(i);});actions.className='detail-controls';
    for(const [label,handler] of [['关闭',()=>detail.close()],['复制 Prompt',async()=>{try{await navigator.clipboard.writeText(pair.prompt);showToast('已复制 Prompt');}catch{showToast('请手动复制','选中上方文字进行复制');}}],['基于此案例尝试',()=>{$('labPrompt').value=pair.prompt+`\n配色：${pair.colors.join('、')}\n框架：${pair.frame}`;detail.close();openView('lab');}]]){const b=document.createElement('button');b.className='secondary-btn';b.textContent=label;b.onclick=handler;actions.append(b);}
    detail.append(heading,img,meta,swatches,prompt,actions);detail.onclose=()=>{if(img.src.startsWith('blob:'))URL.revokeObjectURL(img.src);};detail.showModal();
  }
  function renderPair(pair){
    if(document.querySelector(`[data-pair-id="${CSS.escape(pair.id)}"]`))return;
    const card=document.createElement('article');card.className='gallery-card';card.dataset.category=categories[pair.category];card.dataset.title=pair.title;card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label',`查看 ${pair.title}`);
    card.dataset.pairId=pair.id;const img=document.createElement('img');img.className='pair-cover';img.src=pairImageUrl(pair);img.alt=pair.title;
    const body=document.createElement('div');body.className='card-body';const tag=document.createElement('div');tag.className='tags';const t=document.createElement('span');t.textContent=pair.category;tag.append(t);
    const title=document.createElement('h3');title.textContent=pair.title;const desc=document.createElement('p');desc.textContent=pair.frame;const sw=document.createElement('div');sw.className='pair-swatches';pair.colors.forEach(c=>{const i=document.createElement('i');i.style.background=c;i.title=c;sw.append(i);});body.append(tag,title,desc,sw);card.append(img,body);card.onclick=()=>showPair(pair);card.onkeydown=e=>{if(e.key==='Enter')showPair(pair);};$('gallery').prepend(card);
  }
  $('savePair').addEventListener('click',async()=>{
    if(!picture||!$('pairTitle').value.trim()||!$('uploadPrompt').value.trim())return showToast('请补齐必填内容','图片、标题和 Prompt 均需要填写');
    if(choose.value==='待选择')return showToast('请选择框架','选择最接近的结构，也可以选择自由排版');
    const pair=record(crypto.randomUUID());$('savePair').disabled=true;clearTimeout(draftTimer);
    try{
      const saved=cloudAvailable?await saveCloudPair(pair):(await persist(pair),pair);
      pairs.push(saved);renderPair(saved);filterGallery('全部');search.value='';openView('discover');
      showToast('Prompt—图片对已保存',cloudAvailable?'图片与内容已上传到云端':'已加入本机内容库，点击卡片查看详情');
    }
    catch(error){showToast('保存失败',error instanceof Error?error.message:'请稍后重试');}finally{$('savePair').disabled=false;}
  });
  dbReady.then(db=>new Promise((resolve,reject)=>{const r=db.transaction('assets').objectStore('assets').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);})).then(async records=>{
    const usingCloud=await loadCloudPairs();
    if(!usingCloud)records.filter(r=>r.id!=='draft').sort((a,b)=>a.createdAt-b.createdAt).forEach(r=>{pairs.push(r);renderPair(r);});
    const draft=records.find(r=>r.id==='draft');if(!draft)return;
    $('pairTitle').value=draft.title||'';$('uploadPrompt').value=draft.prompt||'';$('pairModel').value=draft.model||'';count();
    document.querySelectorAll('[data-pair-category]').forEach(b=>b.classList.toggle('active',b.dataset.pairCategory===draft.category));
    if(draft.image)setPicture(draft.image);choose.value=draft.frame||'待选择';colors=draft.colors||[];
    if(colors.length){palette();$('analysisPlaceholder').hidden=true;$('analysisResult').hidden=false;$('frameName').textContent=choose.value;}
  }).catch(()=>showToast('本地存储不可用','可体验上传和配色分析，保存需要允许浏览器存储'));
  const modelContext=document.modelContext;
  if(modelContext?.registerTool){
    modelContext.registerTool({
      name:'list_prompt_image_pairs',title:'查看 Prompt—图片对',
      description:'列出当前内容库中的 Prompt—图片对及其分类、模型、配色和框架。',
      inputSchema:{type:'object',properties:{category:{type:'string'}},additionalProperties:false},
      annotations:{readOnlyHint:true,untrustedContentHint:true},
      execute:({category}={})=>({items:pairs.filter(pair=>!category||pair.category===category).map(({id,title,category:modelCategory,model,frame,colors})=>({id,title,category:modelCategory,model,frame,colors}))})
    });
    modelContext.registerTool({
      name:'open_prompt_image_upload',title:'打开内容上传',
      description:'打开新建 Prompt—图片对的上传界面。',
      inputSchema:{type:'object',properties:{},additionalProperties:false},
      annotations:{readOnlyHint:false,untrustedContentHint:false},
      execute:()=>{openView('upload');return {status:'ready'};}
    });
  }
  window.addEventListener('hashchange',()=>{const name=location.hash.slice(1);if(views.some(v=>v.id===name)&&!$(name).classList.contains('active'))openView(name);});
})();
