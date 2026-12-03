/* ============================ 提示词 skill 装载 ============================ */

// 产线每一步的提示词都独立成一个 Markdown「skill」，源文件在 prototype/prompts/，
// 由 scripts/sync-static.mjs 发布到 prompts/，前端运行时按需取用。
//
// 文件格式：
//   ---                            frontmatter：name / stage / description / input / output / next
//   name: deck-slide
//   ---
//   正文（直到分割线为止）       ← 原样作为系统提示词；{{canvas}} 之类由调用方填
//   <!-- ===== 以下不发给模型 ===== -->
//   校验 / 失败处理              ← 给人看的，不进 prompt
//
// 这样改提示词只改 md，不用碰 JS；加一步就是加一个 md + 一处 SKILL_FILES。

const SKILL_DIR = 'prompts/';

const SKILL_FILES = {
  outline: 'outline.md',
  slide: 'slide.md',
  revise: 'revise.md'
};

// 分割线：它之后的内容是本阶段的校验规则与失败处理，不发给模型
const SKILL_CUT = /<!--\s*=+\s*以下不发给模型\s*=+\s*-->/;

// 风格包/提示词都没加载成功时的最小可用提示词，保证界面不会因为一个 404 就彻底空转
const SKILL_FALLBACK = {
  outline: [
    '你是科研汇报幻灯片的结构设计者。只输出 JSON，不要解释，不要代码块包裹：',
    '{"slides":[{"title":"页面标题","kind":"cover|section|bullets|end","points":["要点一","要点二"]}]}',
    '第一页 cover，最后一页 end，中间 bullets，每页 4–6 条带具体信息的要点，标题写陈述句结论。'
  ].join('\n'),
  slide: [
    '你是资深科研汇报 PPT 设计师。只输出一个 JSON 对象，不要解释，不要代码块包裹：',
    '{"slides":[{"title":"页面标题","html":"<section class=\\"slide\\">…</section>"}]}',
    'html 只写 <section class="slide">…</section>：页标题区、主体、页脚三部分都要有；',
    '含数据的页面用表格或图表承载，不要只用文字列表；禁止 <script>/<iframe>/onclick，禁止外部资源。'
  ].join('\n'),
  revise: [
    '你是资深科研汇报 PPT 设计师，现在只改一页。按用户的修改意见重做，只输出这一段：',
    '<section class="slide">…</section>',
    '不要 JSON，不要代码块，不要解释。用户没提到的部分保持原样，不要自造 class 名，',
    '禁止 <script>/<iframe>/onclick，不要靠缩小字号来塞内容。'
  ].join('\n')
};

// 拆 frontmatter。只认 `key: value` 和缩进列表，够用且不引入 YAML 依赖。
function parseSkillFrontmatter(text) {
  const match = /^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/.exec(text);
  if (!match) return { meta: {}, rest: text };
  const meta = {};
  let currentKey = '';
  for (const line of match[1].split(/\r?\n/)) {
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && currentKey) {
      if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
      meta[currentKey].push(item[1].trim());
      continue;
    }
    const pair = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (!pair) { currentKey = ''; continue; }
    currentKey = pair[1];
    const value = pair[2].trim();
    // `>-` / `|` 这类块标量交给后面的续行累积
    meta[currentKey] = /^[>|][-+]?$/.test(value) ? '' : value;
  }
  return { meta, rest: text.slice(match[0].length) };
}

function parseSkill(md, id) {
  const { meta, rest } = parseSkillFrontmatter(String(md || ''));
  const parts = rest.split(SKILL_CUT);
  return {
    id,
    meta,
    prompt: (parts[0] || '').trim(),
    doc: (parts[1] || '').trim()
  };
}

// {{canvas}} {{guide}} 这种占位符一次性替换；没有对应变量就当空串，避免把花括号漏给模型
function fillSkillPrompt(template, vars = {}) {
  return String(template || '').replace(/\{\{\s*([\w-]+)\s*\}\}/g, (whole, key) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key] ?? '') : '');
}

function skillUrls(file) {
  const root = typeof scriptAssetRoot === 'function' ? scriptAssetRoot() : document.baseURI;
  return [...new Set([
    new URL('/prototype/' + SKILL_DIR + file, location.origin).href,
    new URL(SKILL_DIR + file, root).href,
    new URL(SKILL_DIR + file, document.baseURI).href
  ])];
}

const skillPromises = new Map(); // id -> Promise<{ meta, prompt, doc }>
const skillsReady = new Map();   // id -> skill（同步可读，供渲染/调试查看）

function loadSkill(id = 'slide') {
  const key = SKILL_FILES[id] ? id : 'slide';
  if (skillPromises.has(key)) return skillPromises.get(key);

  const promise = (async () => {
    for (const url of skillUrls(SKILL_FILES[key])) {
      try {
        // 和风格包一样不用 force-cache：提示词是要反复调的
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) continue;
        const skill = parseSkill(await response.text(), key);
        if (!skill.prompt) {
          console.warn('[skill] 提示词为空', url);
          continue;
        }
        skillsReady.set(key, skill);
        return skill;
      } catch (error) {
        console.warn('[skill] 请求异常', url, error);
      }
    }
    const fallback = { id: key, meta: {}, prompt: SKILL_FALLBACK[key], doc: '' };
    skillsReady.set(key, fallback);
    return fallback;
  })();

  skillPromises.set(key, promise);
  return promise;
}

function currentSkill(id) {
  return skillsReady.get(id) || null;
}
