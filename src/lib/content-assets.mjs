// Zola copied every non-Markdown file that sits next to a page (images, PDFs, slides) to the page's URL.
// Astro only reads the Markdown, so this does the copying: content/blog/2025-09-30-x/chart.png is served at
// /blog/x/chart.png, content/events/keyspace-2025/slides/a.pdf at /events/keyspace-2025/slides/a.pdf.
// Files in a folder with no index.md keep their folder names, as in Zola.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripDate, safeSlug } from './zola-paths.mjs';

const ROOT = 'content';

/** [source file, URL path without leading slash] for every asset under content/. */
export function listContentAssets(root = ROOT) {
  const out = [];
  (function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (e.name.endsWith('.md') || e.name.endsWith('.example') || e.name === 'README') continue;
      const segs = path.relative(root, path.dirname(p)).split(path.sep).filter(Boolean);
      let cur = '';
      const mapped = segs.map((seg) => {
        cur = path.join(cur, seg);
        // only a folder that holds an index.md is a page of its own, and only then does its date prefix go
        return fs.existsSync(path.join(root, cur, 'index.md')) ? safeSlug(stripDate(seg)) : seg;
      });
      out.push([p, [...mapped, e.name].join('/')]);
    }
  })(root);
  return out;
}

const TYPES = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml',
  pdf: 'application/pdf', mp4: 'video/mp4', json: 'application/json', txt: 'text/plain',
};

export function contentAssets() {
  return {
    name: 'valkey-content-assets',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const url = decodeURIComponent((req.url ?? '').split(/[?#]/)[0]).replace(/^\//, '');
          const hit = url && listContentAssets().find(([, u]) => u === url);
          if (!hit) return next();
          res.setHeader('Content-Type', TYPES[hit[0].split('.').pop().toLowerCase()] ?? 'application/octet-stream');
          fs.createReadStream(hit[0]).pipe(res);
        });
      },
      'astro:build:done': ({ dir }) => {
        const out = fileURLToPath(dir);
        for (const [src, url] of listContentAssets()) {
          const dest = path.join(out, url);
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(src, dest);
        }
      },
    },
  };
}
