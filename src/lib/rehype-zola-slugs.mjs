// Zola builds heading anchors with the `slug` crate: transliterate to ASCII, lowercase, turn every run of
// non-alphanumeric characters into one "-", trim dashes. Repeats get "-1", "-2". Astro's default (github-slugger)
// drops punctuation instead ("what's" -> "whats" vs Zola "what-s"), which would break links authored for Zola.
import { visit } from 'unist-util-visit';
import anyAscii from 'any-ascii';

export function zolaSlug(text) {
  // deunicode renders each Han character as its own pinyin syllable
  const ascii = anyAscii(text.replace(/[\u4e00-\u9fff]/g, (c) => anyAscii(c) + ' '));
  let out = '';
  let dash = true;
  for (const ch of ascii) {
    if (/[A-Za-z0-9]/.test(ch)) { out += ch.toLowerCase(); dash = false; }
    else if (!dash) { out += '-'; dash = true; }
  }
  return out.replace(/-$/, '');
}

const textOf = (node) =>
  node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join('');

export function rehypeZolaSlugs() {
  return (tree) => {
    const seen = new Set();
    visit(tree, 'element', (node) => {
      if (!/^h[1-6]$/.test(node.tagName)) return;
      let id = zolaSlug(textOf(node));
      if (!id) return;
      if (seen.has(id)) {
        let n = 1;
        while (seen.has(`${id}-${n}`)) n++;
        id = `${id}-${n}`;
      }
      seen.add(id);
      node.properties = { ...node.properties, id };
    });
  };
}
