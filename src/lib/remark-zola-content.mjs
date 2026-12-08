// Lets content written for Zola build unchanged:
//  1. Relative image paths (`![](images/a.png)`) are made absolute, to where the asset is served (see content-assets.mjs).
//     Astro would otherwise try to bundle the file itself, and fails when it does not sit next to the page.
//  2. Zola's {% raw %} / {% endraw %} escape tags are dropped, so `{% raw %}{{.Names}}{% endraw %}` renders as `{{.Names}}`.
import { visit } from 'unist-util-visit';
import path from 'node:path';
import { urlForContent } from './zola-paths.mjs';

const RAW_TAG = /\{%-?\s*(?:end)?raw\s*-?%\}/g;

export function remarkZolaContent() {
  return (tree, file) => {
    // The page's own URL, from its path under content/ (and its slug/path front matter, if any)
    const fm = file.data?.astro?.frontmatter ?? {};
    const filePath = String(file.path ?? '').split(path.sep).join('/');
    const rel = filePath.includes('/content/') ? filePath.slice(filePath.lastIndexOf('/content/') + 9).replace(/\.md$/, '') : '';
    const base = rel ? urlForContent(rel, { slug: fm.slug, path: fm.path }) : '';

    visit(tree, (node) => {
      if (node.type === 'image' && base && !/^(https?:|\/|#|data:|mailto:)/.test(node.url)) {
        node.url = path.posix.normalize(base + node.url.replace(/^\.\//, ''));
      }
      if (typeof node.value === 'string' && (node.type === 'text' || node.type === 'code' || node.type === 'inlineCode' || node.type === 'html')) {
        node.value = node.value.replace(RAW_TAG, '');
      }
    });
  };
}
