// Zola matches code-fence languages case-insensitively ("Java"); Shiki does not.
import { visit } from 'unist-util-visit';
export function remarkCodeLang() {
  return (tree) => visit(tree, 'code', (node) => { if (node.lang) node.lang = node.lang.toLowerCase(); });
}
