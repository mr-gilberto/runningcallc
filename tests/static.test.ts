import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

test('the shipped page and complete module graph work directly under a repository subpath', () => {
  const root = new URL('../', import.meta.url);
  const html = readFileSync(new URL('index.html', root), 'utf8');
  assert.ok(existsSync(new URL('.nojekyll', root)));
  for (const match of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(match[1].startsWith('./'), `Non-relative page asset: ${match[1]}`);
    assert.ok(existsSync(new URL(match[1], root)), `Missing page asset: ${match[1]}`);
  }
  const visited = new Set<string>();
  function visit(module: URL) {
    if (visited.has(module.href)) return;
    visited.add(module.href);
    assert.ok(module.href.startsWith(root.href));
    assert.ok(existsSync(module), `Missing browser module: ${module}`);
    const source = readFileSync(module, 'utf8');
    assert.doesNotMatch(source, /\bfetch\s*\(/, 'The page must calculate without an API');
    for (const match of source.matchAll(/\b(?:from\s+|import\s*)['"]([^'"]+)['"]/g)) {
      assert.match(match[1], /^\.\.?\//, `Bare or external import: ${match[1]}`);
      assert.match(match[1], /\.(?:m?js)$/, `Browser cannot execute this import: ${match[1]}`);
      visit(new URL(match[1], module));
    }
  }
  visit(new URL('assets/app.js', root));
  assert.ok(visited.has(new URL('lib/training/vendor/vdot-runner.mjs', root).href));
  assert.ok(visited.has(new URL('lib/training/preparation.js', root).href));
});
