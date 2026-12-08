// GitHub-flavoured autolink literals turn bare URLs and e-mail addresses into links; Zola (CommonMark) does not.
// A link is "literal" when its source text does not start with "[" or "<".
import { visit } from 'unist-util-visit';
export function remarkNoAutolink() {
  return (tree, file) => {
    const src = String(file.value ?? '');
    visit(tree, 'link', (node, index, parent) => {
      const off = node.position?.start?.offset;
      if (off === undefined || !parent || index === undefined) return;
      const c = src[off];
      if (c === '[' || c === '<') return;
      parent.children.splice(index, 1, ...node.children);
      return index;
    });
  };
}
