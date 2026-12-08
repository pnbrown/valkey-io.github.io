// Front matter in TOML and YAML, redirect aliases, and the files that sit next to pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseFrontMatter, rawDateOf } from '../src/lib/frontmatter.mjs';
import { collectAliases } from '../src/lib/aliases.mjs';
import { listContentAssets } from '../src/lib/content-assets.mjs';

const toml = '+++\ntitle = "T"\ndate= 2024-05-01 01:01:01\naliases = ["/old/"]\n[taxonomies]\nblog_type = ["How-to"]\n+++\nbody\n';

test('TOML front matter, including a blank line before the fence', () => {
  assert.equal(parseFrontMatter(toml).title, 'T');
  assert.deepEqual(parseFrontMatter(toml).taxonomies.blog_type, ['How-to']);
  assert.equal(parseFrontMatter('\n' + toml).title, 'T');
});

test('YAML front matter (author bios)', () => {
  const fm = parseFrontMatter('---\ntitle: Nigel\nextra:\n  github: pnbrown\n---\nbio\n');
  assert.equal(fm.extra.github, 'pnbrown');
});

test('no front matter gives an empty object', () => assert.deepEqual(parseFrontMatter('just text'), {}));

test('the date is read as written', () => {
  assert.equal(rawDateOf(toml), '2024-05-01 01:01:01');
  assert.equal(rawDateOf('+++\ndate = 2026-11-06\n+++\n'), '2026-11-06');
  assert.equal(rawDateOf('+++\ndate = "2024-01-02 03:04:05"\n+++\n'), '2024-01-02 03:04:05');
  assert.equal(rawDateOf('---\ndate: 2024-12-20\n---\n'), '2024-12-20');
});

function tree(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'valkey-content-'));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

test('aliases become redirects to the page URL', () => {
  const root = tree({
    'blog/2024-04-26-modules-101.md': '+++\ntitle = "M"\naliases = ["/blog/modules/2024/05/modules-101/"]\n+++\n',
    'blog/draft.md': '+++\ntitle = "D"\ndraft = true\naliases = ["/old-draft/"]\n+++\n',
    'topics/_index.md': '+++\naliases = ["/docs/topics/", "/docs/"]\n+++\n',
  });
  assert.deepEqual(collectAliases(root), {
    '/blog/modules/2024/05/modules-101': '/blog/modules-101/',
    '/docs/topics': '/topics/',
    '/docs': '/topics/',
  });
});

test('assets next to a page are served at the page URL; notes and Markdown are not', () => {
  const root = tree({
    'blog/2025-09-30-hash-fields/index.md': '+++\n+++\n',
    'blog/2025-09-30-hash-fields/chart.png': 'x',
    'blog/2025-09-30-hash-fields/images/a.png': 'x',
    'events/keyspace-2025/slides/talk.pdf': 'x',
    'blog/README': 'notes',
    'blog/example-post.md.example': 'notes',
  });
  const urls = listContentAssets(root).map(([, u]) => u).sort();
  assert.deepEqual(urls, ['blog/hash-fields/chart.png', 'blog/hash-fields/images/a.png', 'events/keyspace-2025/slides/talk.pdf']);
});
