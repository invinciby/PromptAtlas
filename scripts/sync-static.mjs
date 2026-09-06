import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd();
const output = join(root, 'public', 'prototype');
await mkdir(output, { recursive: true });
for (const name of ['index.html', 'styles.css', 'upload.css', 'app.js', 'upload.js']) {
  await copyFile(join(root, name), join(output, name));
}
