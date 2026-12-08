// Zola shortcodes used in content: {{< youtube id="..." class="..." playlist="..." autoplay=true />}} and youtube_vertical.
// Port of templates/components.html. Values go into raw HTML, so ids are checked and the class is escaped.
import { visit } from 'unist-util-visit';

const RE = /^\{\{<\s*(youtube_vertical|youtube)\s+([^>]*?)\s*\/?>\}\}$/;
const ID = /^[\w-]+$/; // YouTube video and playlist ids

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function attrs(s) {
  const out = {};
  for (const m of s.matchAll(/(\w+)\s*=\s*(?:"([^"]*)"|(\w+))/g)) out[m[1]] = m[2] ?? m[3];
  return out;
}

export function remarkShortcodes() {
  return (tree, file) => {
    visit(tree, 'paragraph', (node, index, parent) => {
      if (node.children.length !== 1 || node.children[0].type !== 'text') return;
      const m = RE.exec(node.children[0].value.trim());
      if (!m || !parent || index === undefined) return;
      const [, name, rest] = m;
      const a = attrs(rest);
      // A bad shortcode fails the build with the file name, so it is fixed instead of publishing broken or unsafe HTML.
      if (!a.id || !ID.test(a.id) || (a.playlist && !ID.test(a.playlist))) {
        throw new Error(`${file?.path ?? 'content'}: invalid ${name} shortcode, id and playlist must be letters, digits, "-" or "_": ${node.children[0].value.trim()}`);
      }
      let html;
      if (name === 'youtube_vertical') {
        html = `<div class="youtube-vertical">\n<iframe src="https://www.youtube-nocookie.com/embed/${a.id}" title="YouTube video player" loading="lazy" webkitallowfullscreen mozallowfullscreen allowfullscreen></iframe>\n</div>`;
      } else {
        const q = [];
        if (a.playlist) q.push(`list=${a.playlist}`);
        if (a.autoplay === 'true') q.push('autoplay=1');
        const src = `https://www.youtube-nocookie.com/embed/${a.id}${q.length ? '?' + q.join('&amp;') : ''}`;
        html = `<div${a.class ? ` class="${escapeAttr(a.class)}"` : ''}>\n<iframe src="${src}" webkitallowfullscreen mozallowfullscreen allowfullscreen></iframe>\n</div>`;
      }
      parent.children[index] = { type: 'html', value: html };
    });
  };
}
