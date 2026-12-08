// URLs must stay exactly what Zola produced, or every inbound link and search result breaks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { urlForContent, assetDirFor, stripDate } from '../src/lib/zola-paths.mjs';
import { zolaSlug, rehypeZolaSlugs } from '../src/lib/rehype-zola-slugs.mjs';

test('page URLs drop the date prefix of the file or folder', () => {
  assert.equal(urlForContent('blog/2024-04-12-hello-world'), '/blog/hello-world/');
  assert.equal(urlForContent('blog/2025-09-30-hash-fields-expiration/index'), '/blog/hash-fields-expiration/');
  assert.equal(urlForContent('blog/whats-new-june-2024'), '/blog/whats-new-june-2024/');
  assert.equal(urlForContent('blog/2026-10-15-ValkeyConf2026/index'), '/blog/ValkeyConf2026/'); // case is kept
});

test('sections, the home page and overrides', () => {
  assert.equal(urlForContent('_index'), '/');
  assert.equal(urlForContent('events/_index'), '/events/');
  assert.equal(urlForContent('index'), '/');
  assert.equal(urlForContent('blog/2024-01-01-x', { slug: 'other' }), '/blog/other/');
  assert.equal(urlForContent('blog/2024-01-01-x', { path: '/custom/place' }), '/custom/place/');
});

test('colocated assets are served from the slug folder', () => {
  assert.equal(assetDirFor('blog/2025-09-30-hash-fields-expiration'), 'blog/hash-fields-expiration');
  assert.equal(stripDate('2024-04-12-x'), 'x');
  assert.equal(stripDate('keyspace-2025'), 'keyspace-2025');
});

test('heading anchors follow Zola: punctuation becomes one dash', () => {
  assert.equal(zolaSlug("What's the Valkey memory footprint?"), 'what-s-the-valkey-memory-footprint');
  assert.equal(zolaSlug('SSL/TLS'), 'ssl-tls');
  assert.equal(zolaSlug('BLPOP inside a MULTI/EXEC transaction'), 'blpop-inside-a-multi-exec-transaction');
  assert.equal(zolaSlug('nondeterministic_output'), 'nondeterministic-output');
  assert.equal(zolaSlug('日期 / When'), 'ri-qi-when');
  assert.equal(zolaSlug('Résumé'), 'resume');
});

test('repeated headings get -1, -2', () => {
  const h = (text) => ({ type: 'element', tagName: 'h2', properties: {}, children: [{ type: 'text', value: text }] });
  const tree = { type: 'root', children: [h('Usage'), h('Usage'), h('Usage')] };
  rehypeZolaSlugs()(tree);
  assert.deepEqual(tree.children.map((n) => n.properties.id), ['usage', 'usage-1', 'usage-2']);
});
