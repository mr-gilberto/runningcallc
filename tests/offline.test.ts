import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
function harness(fetcher: () => Promise<Response>, failCache = false) {
  const events = new Map<string, (event: any) => void>();
  const data = new Map<string, Response>();
  const key = (request: string | Request) => typeof request === 'string' ? request : request.url;
  const cache = { put: async (request: string | Request, response: Response) => { if (failCache) throw new Error('quota'); data.set(key(request), response); }, addAll: async () => undefined };
  vm.runInNewContext(source, { self: { location: { origin: 'https://example.test' }, registration: { scope: 'https://example.test/runningcallc/' }, addEventListener: (name: string, listener: (event: any) => void) => events.set(name, listener) },
    caches: { open: async () => cache, match: async (request: string | Request) => data.get(key(request))?.clone() }, fetch: fetcher, URL, Response });
  return { data, run: async (request: Request) => {
    let result: Promise<Response> | undefined;
    events.get('fetch')!({ request, respondWith: (response: Promise<Response>) => { result = response; } });
    return result;
  } };
}

test('cache quota failure never replaces a successful network response with stale or missing content', async () => {
  const network = () => { const response = new Response('fresh-network'); Object.defineProperty(response, 'type', { value: 'basic' }); return Promise.resolve(response); };
  const sw = harness(network, true);
  const url = 'https://example.test/runningcallc/assets/app.js';
  sw.data.set(url, new Response('old-cache'));
  assert.equal(await (await sw.run(new Request(url)))!.text(), 'fresh-network');
  sw.data.clear();
  assert.equal(await (await sw.run(new Request(url)))!.text(), 'fresh-network');
});

test('offline requests use repository-scoped cached content and navigation fallback', async () => {
  const sw = harness(async () => { throw new Error('offline'); });
  const index = 'https://example.test/runningcallc/index.html';
  sw.data.set(index, new Response('cached-ritmo'));
  assert.equal(await (await sw.run(new Request(index)))!.text(), 'cached-ritmo');
  const navigation = new Request('https://example.test/runningcallc/?new');
  Object.defineProperty(navigation, 'mode', { value: 'navigate' });
  assert.equal(await (await sw.run(navigation))!.text(), 'cached-ritmo');
  assert.equal(await sw.run(new Request('https://example.test/another-app/')), undefined);
});

test('every explicitly cached static asset exists and root manifest retains relative Pages paths', () => {
  const root = new URL('../', import.meta.url);
  const match = source.match(/const FILES = (\[[\s\S]*?\]);/)!;
  const cached = new Set<string>(JSON.parse(match[1]));
  for (const path of cached) assert.ok(existsSync(new URL(path, root)), `Missing precache asset ${path}`);
  const visited = new Set<string>();
  const visit = (path: string) => {
    if (visited.has(path)) return;
    visited.add(path);
    assert.ok(cached.has(path), `Missing offline module ${path}`);
    const file = new URL(path, root);
    const module = ts.createSourceFile(file.pathname, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
    for (const statement of module.statements) {
      if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
      if (statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) visit(`./${new URL(statement.moduleSpecifier.text, file).pathname.slice(root.pathname.length)}`);
    }
  };
  visit('./assets/app.js');
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', root), 'utf8'));
  assert.equal(manifest.start_url, './'); assert.equal(manifest.scope, './');
  for (const icon of manifest.icons) assert.ok(existsSync(new URL(icon.src, root)));
});
