// 风格包静态校验：结构、画布、提示词预算。
// 用法：node scripts/check-style-packs.mjs
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = join(process.cwd(), 'prototype', 'prompts', 'styles');
const PROMPT_BUDGET = 24000; // 单次系统提示词字符上限（约 8k tokens）

const files = (await readdir(dir)).filter(name => name.endsWith('.md'));
if (!files.length) {
  console.error('✗ 没有找到任何风格包');
  process.exit(1);
}

let failed = 0;
const fail = (file, message) => {
  console.error(`✗ ${file}: ${message}`);
  failed += 1;
};

for (const file of files) {
  const md = await readFile(join(dir, file), 'utf8');

  const canvas = /<!--\s*canvas:\s*(\d+)\s*[x×]\s*(\d+)\s*-->/i.exec(md);
  if (!canvas) {
    fail(file, '缺少 <!-- canvas: WxH --> 元信息');
  } else {
    const ratio = Number(canvas[1]) / Number(canvas[2]);
    if (Math.abs(ratio - 16 / 9) > 0.01) fail(file, `画布 ${canvas[1]}×${canvas[2]} 不是 16:9`);
  }

  // 与 prototype/js/13-style.js 的解析规则保持一致：只有「## 范例页」小节里的 html 块才算范例
  const [beforeExamples, afterExamples = ''] = md.split(/^[ \t]*##[ \t]*范例页[ \t]*$/m);
  if (md === beforeExamples) fail(file, '缺少「## 范例页」小节');

  const cssBlocks = [...beforeExamples.matchAll(/```css\s*\r?\n([\s\S]*?)```/g)];
  if (cssBlocks.length !== 1) fail(file, `css 代码块应恰好 1 个，实际 ${cssBlocks.length} 个`);
  const css = cssBlocks[0]?.[1]?.trim() || '';
  if (css && !css.includes('.slide')) fail(file, 'css 里没有 .slide 基础规则');
  if (/\{\s*\}/.test(css)) fail(file, 'css 里存在空规则块');

  const htmlBlocks = [...afterExamples.matchAll(/```html\s*\r?\n([\s\S]*?)```/g)].map(m => m[1].trim());
  if (!htmlBlocks.length) fail(file, '范例页小节里没有 html 范例块');

  htmlBlocks.forEach((html, index) => {
    if (!/^<section class="slide/i.test(html)) fail(file, `第 ${index + 1} 个范例不是以 <section class="slide"> 开头`);
    const open = (html.match(/<section\b/g) || []).length;
    const close = (html.match(/<\/section>/g) || []).length;
    if (open !== close) fail(file, `第 ${index + 1} 个范例 section 标签不配对（${open} 开 / ${close} 闭）`);
    if (/\b(onclick|onload|onerror)=/i.test(html)) fail(file, `第 ${index + 1} 个范例含事件属性`);
    if (/<script/i.test(html)) fail(file, `第 ${index + 1} 个范例含 <script>`);
  });

  // 系统提示词 = 正文 + css + 范例，粗略估算字符预算
  const guideLength = md
    .replace(/```css\s*\r?\n[\s\S]*?```/g, '')
    .replace(/```html\s*\r?\n[\s\S]*?```/g, '')
    .length;
  const promptLength = guideLength + css.length + htmlBlocks.join('').length;
  if (promptLength > PROMPT_BUDGET) fail(file, `提示词 ${promptLength} 字符，超出预算 ${PROMPT_BUDGET}`);

  if (!failed) {
    console.log(`✓ ${file}  画布 ${canvas?.[1]}×${canvas?.[2]}  css ${css.length} 字  范例 ${htmlBlocks.length} 页  提示词约 ${promptLength} 字符`);
  }
}

if (failed) {
  console.error(`\n共 ${failed} 处问题`);
  process.exit(1);
}
console.log(`\n全部 ${files.length} 个风格包通过校验`);
