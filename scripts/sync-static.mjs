import { cp, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const src = join(root, 'prototype');
const output = join(root, 'public', 'prototype');

// public/prototype/ 整个是产线产物，先清空再重建，
// 免得删掉源文件后这里留下永远不加载的旧副本（app.js、upload.* 就是这么来的）。
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const name of ['index.html', 'styles.css']) {
  await cp(join(src, name), join(output, name));
}

// js/ 与 prompts/ 都是运行时资源，原样随静态资源发布。
// prompts/ 下两套 Markdown，都是运行时读给模型的提示词：
//   styles/   每种视觉风格一份（基础 CSS + 组件速查 + 范例页）
//   *.md      产线每一步一份（outline / slide / revise）
await cp(join(src, 'js'), join(output, 'js'), { recursive: true });
await cp(join(src, 'prompts'), join(output, 'prompts'), { recursive: true });

// 第三方库单独放 public/vendor/，不走 prototype/ 那套源码目录：
// dev server 会把 js/ 当工程源码做 CJS→ESM 转换，UMD 包（PptxGenJS）会被改坏。
// public/ 下是原样返回的静态资源，导出才能正常加载。
const vendorOut = join(root, 'public', 'vendor');
await rm(vendorOut, { recursive: true, force: true });
await cp(join(src, 'js', 'vendor'), vendorOut, { recursive: true });
// prototype 里那份用不上（页面按绝对路径 /vendor/ 取），删掉免得留一份永远不加载的副本
await rm(join(output, 'js', 'vendor'), { recursive: true, force: true });
