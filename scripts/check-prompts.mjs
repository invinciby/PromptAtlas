// 校验产线每一步的提示词 skill：frontmatter 完整、分割线存在、占位符都能被填上。
// 用法：node scripts/check-prompts.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const dir = join(root, 'prototype', 'prompts');

// 运行时能提供的变量（见 prototype/js/13-style.js 的 stylePackVars 与 buildReviseSystemPrompt）
const ALLOWED_VARS = new Set(['canvas', 'guide', 'examples', 'index', 'total']);
const REQUIRED_META = ['name', 'stage', 'description', 'input', 'output'];
const SKIP = new Set(['校验', '失败处理']);
const PROMPT_BUDGET = 20000; // 单个 skill 的系统提示词上限，超了说明该拆

const CUT = /<!--\s*=+\s*以下不发给模型\s*=+\s*-->/;

let failed = 0;
const fail = (file, msg) => { failed += 1; console.error(`✗ ${file}：${msg}`); };

const files = readdirSync(dir).filter(name => name.endsWith('.md')).sort();
if (!files.length) {
  console.error(`✗ ${dir} 下没有 .md 文件`);
  process.exit(1);
}

for (const file of files) {
  const md = readFileSync(join(dir, file), 'utf8');

  /* ---- frontmatter ---- */
  const fm = /^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n/.exec(md);
  if (!fm) { fail(file, '缺少 frontmatter（文件必须以 --- 开头的元信息块起手）'); continue; }
  for (const key of REQUIRED_META) {
    if (!new RegExp(`^${key}\\s*:`, 'm').test(fm[1])) fail(file, `frontmatter 缺少 ${key}`);
  }

  /* ---- 分割线 ---- */
  const parts = md.split(CUT);
  if (parts.length < 2) fail(file, '缺少「以下不发给模型」分割线，校验规则会被一起发给模型');
  const prompt = (parts[0] || '').replace(fm[0], '').trim();
  if (!prompt) { fail(file, '提示词正文为空'); continue; }

  /* ---- 占位符 ---- */
  const placeholders = [...prompt.matchAll(/\{\{\s*([\w-]+)\s*\}\}/g)].map(match => match[1]);
  for (const key of new Set(placeholders)) {
    if (!ALLOWED_VARS.has(key)) fail(file, `占位符 {{${key}}} 运行时填不上（可用：${[...ALLOWED_VARS].join(' / ')}）`);
  }

  /* ---- 结构 ---- */
  // 短提示词（几百字）不需要分节；长的必须分节，否则模型很难定位规则
  if (prompt.length > 800 && !/^#{1,2}\s+/m.test(prompt)) {
    fail(file, '提示词超过 800 字却没有任何 ## 分节，模型很难定位规则');
  }

  /* ---- 体积 ---- */
  if (prompt.length > PROMPT_BUDGET) fail(file, `提示词 ${prompt.length} 字符，超过预算 ${PROMPT_BUDGET}，考虑拆分`);

  /* ---- 注释残留 ---- */
  if (/<!--(?!\s*=+\s*以下不发给模型)/.test(prompt)) fail(file, '提示词正文里还有 HTML 注释，会被原样发给模型');

  if (!failed) {
    console.log(`✓ ${file.padEnd(12)} 提示词 ${String(prompt.length).padStart(5)} 字符  占位符 ${placeholders.length ? [...new Set(placeholders)].join(', ') : '无'}`);
  }
}

if (failed) {
  console.error(`\n${failed} 项未通过`);
  process.exit(1);
}
console.log(`\n全部 ${files.length} 个提示词 skill 通过校验`);
