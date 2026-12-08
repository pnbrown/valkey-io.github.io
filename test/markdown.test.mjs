// Markdown written for Zola must render the same here: docs links, images, raw tags, shortcodes, autolinks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixLinksDocs, fixLinksCommand } from '../src/lib/docs-links.ts';
import { remarkZolaContent } from '../src/lib/remark-zola-content.mjs';
import { remarkShortcodes } from '../src/lib/remark-shortcodes.mjs';
import { remarkNoAutolink } from '../src/lib/remark-no-autolink.mjs';

test('valkey-doc links become site URLs', () => {
  assert.equal(fixLinksDocs('[a](../commands/set.md)'), '[a](/commands/set)');
  assert.equal(fixLinksDocs('[a](../topics/acl.md#roles)'), '[a](/topics/acl#roles)');
  assert.equal(fixLinksDocs('[a](introduction.md)'), '[a](/topics/introduction)');
  assert.equal(fixLinksDocs('[a](https://example.com/x.md)'), '[a](https://example.com/x.md)');
  assert.equal(fixLinksCommand('[a](../topics/acl.md)'), '[a](/topics/acl)');
  assert.equal(fixLinksCommand('[a](get.md)'), '[a](/commands/get)');
});

const walk = (n, f) => { f(n); (n.children ?? []).forEach((c) => walk(c, f)); };

test('relative image paths point at where the file is served; Zola raw tags are dropped', () => {
  const tree = { type: 'root', children: [
    { type: 'image', url: 'images/a.png' },
    { type: 'image', url: './b.png' },
    { type: 'image', url: '/assets/c.png' },
    { type: 'image', url: 'https://example.com/d.png' },
    { type: 'code', value: "docker ps --format '{% raw %}{{.Names}}{% endraw %}'" },
  ] };
  remarkZolaContent()(tree, { path: '/repo/content/blog/2025-09-30-hash-fields/index.md', data: { astro: { frontmatter: {} } } });
  assert.deepEqual(tree.children.slice(0, 4).map((n) => n.url), [
    '/blog/hash-fields/images/a.png', '/blog/hash-fields/b.png', '/assets/c.png', 'https://example.com/d.png',
  ]);
  assert.equal(tree.children[4].value, "docker ps --format '{{.Names}}'");
});

test('youtube shortcodes', () => {
  const para = (value) => ({ type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', value }] }] });
  const a = para('{{< youtube id="abc" class="my" />}}');
  remarkShortcodes()(a);
  assert.match(a.children[0].value, /<div class="my">[\s\S]*youtube-nocookie\.com\/embed\/abc"/);
  const b = para('{{< youtube_vertical id="xyz" />}}');
  remarkShortcodes()(b);
  assert.match(b.children[0].value, /youtube-vertical[\s\S]*embed\/xyz/);
});

test('shortcode values cannot inject HTML', () => {
  const para = (value) => ({ type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', value }] }] });
  assert.throws(() => remarkShortcodes()(para('{{< youtube id="a<b" />}}'), { path: 'x.md' }), /invalid youtube shortcode/);
  assert.throws(() => remarkShortcodes()(para('{{< youtube id="ok" playlist="a b" />}}'), { path: 'x.md' }), /invalid youtube shortcode/);
  assert.throws(() => remarkShortcodes()(para('{{< youtube class="x" />}}'), { path: 'x.md' }), /invalid youtube shortcode/);
  const t = para('{{< youtube id="ok" class="a&quot;b" playlist="PL-1_x" autoplay=true />}}');
  remarkShortcodes()(t, { path: 'x.md' });
  assert.match(t.children[0].value, /embed\/ok\?list=PL-1_x&amp;autoplay=1"/);
});

test('bare URLs are not turned into links, written links are kept', () => {
  const link = (offset, url) => ({ type: 'link', url, position: { start: { offset } }, children: [{ type: 'text', value: url }] });
  const src = 'see https://a.example and [x](https://b.example) and <https://c.example>';
  const tree = { type: 'root', children: [{ type: 'paragraph', children: [
    link(src.indexOf('https://a'), 'https://a.example'),
    link(src.indexOf('[x]'), 'https://b.example'),
    link(src.indexOf('<https'), 'https://c.example'),
  ] }] };
  remarkNoAutolink()(tree, { value: src });
  const kinds = tree.children[0].children.map((n) => n.type);
  assert.deepEqual(kinds, ['text', 'link', 'link']);
});
