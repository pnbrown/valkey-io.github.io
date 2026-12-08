// Zola's `aliases` front matter makes redirect pages. Astro does the same with `redirects` in astro.config.mjs;
// this reads the front matter at config time to build that map.
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontMatter } from './frontmatter.mjs';
import { urlForContent } from './zola-paths.mjs';

export function collectAliases(contentDir = 'content') {
  const redirects = {};
  (function walk(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!e.name.endsWith('.md')) continue;
      let fm;
      try { fm = parseFrontMatter(fs.readFileSync(p, 'utf8')); } catch { continue; }
      if (!fm.aliases?.length || fm.draft) continue;
      const rel = path.relative(contentDir, p).replace(/\.md$/, '').split(path.sep).join('/');
      const target = urlForContent(rel, fm);
      for (const a of fm.aliases) {
        const from = '/' + a.replace(/^\/+|\/+$/g, '');
        if (from !== '/' && from + '/' !== target) redirects[from] = target;
      }
    }
  })(contentDir);
  return redirects;
}
