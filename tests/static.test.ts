import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import ts from 'typescript';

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
    const parsed = ts.createSourceFile(module.pathname, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    for (const statement of parsed.statements) {
      if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
      const specifier = statement.moduleSpecifier;
      if (!specifier || !ts.isStringLiteral(specifier)) continue;
      assert.match(specifier.text, /^\.\.?\//, `Bare or external import: ${specifier.text}`);
      assert.match(specifier.text, /\.(?:m?js)$/, `Browser cannot execute this import: ${specifier.text}`);
      visit(new URL(specifier.text, module));
    }
  }
  visit(new URL('assets/app.js', root));
  assert.ok(visited.has(new URL('lib/training/vendor/vdot-runner.mjs', root).href));
  assert.ok(visited.has(new URL('lib/training/preparation.js', root).href));
});
