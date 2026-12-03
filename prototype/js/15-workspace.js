/* ============================ 本地工作区 ============================ */

// 每个任务一个本地文件夹：<工作区>/<任务>/<时间戳-主题>/ 下存放 input.json、prompt.md、reply.txt、result.*
// 网页版用 File System Access API；句柄存 IndexedDB，授权失效时需要用户重新点一次。
const WS_DB = 'promptatlas-workspace';
const WS_STORE = 'handles';
const WS_TASK_DIRS = { outline: 'outline', html: 'html', optimizer: 'optimizer', image: 'image' };

function wsOpenDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(WS_DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(WS_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function wsGetHandle() {
  try {
    const db = await wsOpenDb();
    return await new Promise(resolve => {
      const req = db.transaction(WS_STORE).objectStore(WS_STORE).get('root');
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch { return null; }
}

async function wsSaveHandle(handle) {
  const db = await wsOpenDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(WS_STORE, 'readwrite');
    tx.objectStore(WS_STORE).put(handle, 'root');
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function wsEnsurePermission(handle, prompt = false) {
  const opts = { mode: 'readwrite' };
  if ((await handle.queryPermission(opts)) === 'granted') return true;
  return prompt && (await handle.requestPermission(opts)) === 'granted';
}

// 让用户选择工作区根目录（必须由点击触发）
async function chooseWorkspace() {
  if (!window.showDirectoryPicker) {
    toast('浏览器不支持', '请使用 Chrome / Edge，或等桌面版。');
    return null;
  }
  try {
    const handle = await window.showDirectoryPicker({ mode: 'readwrite', id: 'promptatlas' });
    await wsSaveHandle(handle);
    for (const name of Object.values(WS_TASK_DIRS)) await handle.getDirectoryHandle(name, { create: true });
    toast('工作区已设置', `${handle.name}/ 下已建立 outline、html、optimizer、image 四个任务文件夹。`);
    return handle;
  } catch (error) {
    if (error?.name !== 'AbortError') toast('设置失败', error.message);
    return null;
  }
}

function wsSlug(text) {
  return String(text || 'untitled').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'untitled';
}

// 在任务文件夹下新建一次运行的目录，并写入若干文件；未设置工作区时静默跳过
// files: { 'input.json': string, 'prompt.md': string, ... }
async function saveTaskRun(task, title, files) {
  const root = await wsGetHandle();
  if (!root || !(await wsEnsurePermission(root))) return null;
  try {
    const taskDir = await root.getDirectoryHandle(WS_TASK_DIRS[task] || task, { create: true });
    const stamp = new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19);
    const runDir = await taskDir.getDirectoryHandle(`${stamp}-${wsSlug(title)}`, { create: true });
    for (const [name, content] of Object.entries(files)) {
      const file = await runDir.getFileHandle(name, { create: true });
      const writable = await file.createWritable();
      await writable.write(content);
      await writable.close();
    }
    return `${root.name}/${WS_TASK_DIRS[task] || task}/${runDir.name}`;
  } catch (error) {
    console.warn('[workspace] 写入失败', error);
    return null;
  }
}

async function workspaceStatus() {
  const root = await wsGetHandle();
  if (!root) return { set: false };
  return { set: true, name: root.name, granted: await wsEnsurePermission(root) };
}

/* ---------- 连接弹层里的工作区入口 ---------- */

async function refreshWorkspaceState() {
  const el = document.querySelector('#workspaceState');
  const btn = document.querySelector('#chooseWorkspace');
  if (!el || !btn) return;
  if (!window.showDirectoryPicker) {
    el.textContent = '当前浏览器不支持，请使用 Chrome / Edge，或等桌面版';
    btn.disabled = true;
    return;
  }
  const status = await workspaceStatus();
  if (!status.set) { el.textContent = '未设置，生成结果暂不落盘'; btn.textContent = '选择文件夹'; return; }
  el.textContent = status.granted ? `${status.name}/（已授权）` : `${status.name}/（需要重新授权）`;
  btn.textContent = status.granted ? '更换文件夹' : '重新授权';
}

document.querySelector('#chooseWorkspace')?.addEventListener('click', async () => {
  const existing = await wsGetHandle();
  if (existing && !(await wsEnsurePermission(existing))) {
    // 授权失效：点击本身就是用户手势，直接请求重新授权
    if (await wsEnsurePermission(existing, true)) { await refreshWorkspaceState(); return; }
  }
  await chooseWorkspace();
  await refreshWorkspaceState();
});

document.querySelector('#openConnect')?.addEventListener('click', refreshWorkspaceState);
document.querySelector('#modelsBtn')?.addEventListener('click', refreshWorkspaceState);
