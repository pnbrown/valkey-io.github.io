import fs from 'node:fs';
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import { collectAliases } from './src/lib/aliases.mjs';
import { collectDocsAliases } from './src/lib/docs-aliases.mjs';
import { docsAssets } from './src/lib/docs-assets.mjs';
import { contentAssets } from './src/lib/content-assets.mjs';
import { remarkZolaContent } from './src/lib/remark-zola-content.mjs';
import { remarkShortcodes } from './src/lib/remark-shortcodes.mjs';
import { remarkCodeLang } from './src/lib/remark-code-lang.mjs';
import { remarkNoAutolink } from './src/lib/remark-no-autolink.mjs';
import { rehypeZolaSlugs } from './src/lib/rehype-zola-slugs.mjs';

// PR previews are built with SITE_URL=https://pr-<N>--valkey-preview.netlify.app (see .github/workflows/preview.yml)
const site = process.env.SITE_URL || 'https://valkey.io';

export default defineConfig({
  site,
  trailingSlash: 'always',
  // Same layout as the Zola site: assets in static/, build output in public/ (CI, previews and link checks read public/).
  publicDir: './static',
  outDir: './public',
  build: { format: 'directory' },
  redirects: { ...collectAliases(), ...collectDocsAliases() },
  integrations: [
    sitemap(),
    docsAssets(),
    contentAssets(),
    {
      // Zola served /sitemap.xml (robots.txt points at it); @astrojs/sitemap writes sitemap-index.xml + sitemap-0.xml.
      name: 'sitemap-xml-alias',
      hooks: {
        'astro:build:done': ({ dir }) => {
          const src = new URL('sitemap-0.xml', dir);
          if (fs.existsSync(src)) fs.copyFileSync(src, new URL('sitemap.xml', dir));
          // Zola writes an alias ending in .html (e.g. /slack.html) as that file; Astro makes a directory.
          for (const name of fs.readdirSync(dir)) {
            if (!name.endsWith('.html') || !fs.statSync(new URL(name, dir)).isDirectory()) continue;
            const d = new URL(name + '/', dir);
            const html = fs.readFileSync(new URL('index.html', d));
            fs.rmSync(d, { recursive: true });
            fs.writeFileSync(new URL(name, dir), html);
          }
        },
      },
    },
  ],
  markdown: {
    syntaxHighlight: 'shiki',
    shikiConfig: { theme: 'github-dark-default' },
    // Zola-compatible Markdown: no curly quotes, and the plugins in src/lib that keep old content building unchanged.
    processor: unified({
      smartypants: false,
      remarkPlugins: [remarkZolaContent, remarkShortcodes, remarkCodeLang, remarkNoAutolink],
      rehypePlugins: [rehypeZolaSlugs],
    }),
  },
  vite: {
    css: { preprocessorOptions: { scss: { api: 'modern-compiler', quietDeps: true, silenceDeprecations: ['import', 'global-builtin', 'mixed-decls', 'color-functions', 'slash-div'] } } },
  },
});
