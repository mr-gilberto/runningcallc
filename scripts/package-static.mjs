// Optional Sites packaging only. GitHub Pages serves the tracked files directly, without this step.
import { cp, mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const destination = resolve('dist');
await rm(destination, { recursive: true, force: true });
await mkdir(destination, { recursive: true });
for (const path of ['index.html', '.nojekyll', 'manifest.webmanifest', 'sw.js', 'assets', 'lib/training', 'docs']) {
  await cp(path, resolve(destination, path), { recursive: true, filter: file => !file.endsWith('.ts') && !file.endsWith('.cjs') });
}
console.log('Static files copied to dist; no compilation.');
