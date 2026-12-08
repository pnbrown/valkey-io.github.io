// Ports of the link-fixing components in templates/macros/docs.html and macros/command.html.
// The patterns and their order are the same as in the Zola templates (Rust regex syntax is
// translated to JS: (?P<x>) -> (?<x>), $x -> $<x>), so the same Markdown produces the same URLs.

type Rule = [RegExp, string];

const DOCS_RULES: Rule[] = [
  [/\]\(#(?<hash>.*?\))/g, '](--$<hash>'],
  [/\]\((?<url>httpsd?:\/\/.*?\))/g, '](-$<url>'],
  [/\]\(\.\.\/commands\/(?<fname>\w.*?)(.md)?#(?<hash>.*?)\)/g, '](/commands/$<fname>#$<hash>)'],
  [/\]\(\.\.\/commands\/(?<fname>\w.*?)(.md)?\)/g, '](/commands/$<fname>)'],
  [/\]\(\.\.\/commands\/#(?<hash>\w.*?)\)/g, '](/commands/#$<hash>)'],
  [/\]\(\.\.\/topics\/(?<fname>\w.*?)(.md)?#(?<hash>.*?)\)/g, '](/topics/$<fname>#$<hash>)'],
  [/\]\(\.\.\/topics\/(?<fname>\w.*?)(.md)?\)/g, '](/topics/$<fname>)'],
  [/\]\(\.\.\/topics\/\)/g, '](/topics/)'],
  [/\]\(\.\.\/clients\/\)/g, '](/clients/)'],
  [/\]\(\.\/\)/g, '](/topics/)'],
  [/\]\(index\.md\)/g, '](/topics/)'],
  [/\]\((?<fname>\w.*?)(.md)\)/g, '](/topics/$<fname>)'],
  [/\]\((?<fname>\w.*?)(.md)?#(?<hash>.*?)\)/g, '](/topics/$<fname>#$<hash>)'],
  [/\]\((?<fname>.*?).png\)/g, '](/topics/$<fname>.png)'],
  [/\]\((?<fname>.*?).gif\)/g, '](/topics/$<fname>.gif)'],
  [/\]\((?<fname>\w.*?)(.md)?\)/g, '](/topics/$<fname>)'],
  [/\]\(\-(?<url>https?:\/\/.*?\))/g, ']($<url>'],
  [/\]\(\--(?<hash>.*?\))/g, '](#$<hash>'],
  [/\.\.\/commands\//g, '/commands/'],
  [/\[(?<id>.*)\]:\s*https:\/\/(?<url>.*)/g, '[$<id>} https://$<url>'],
  [/\[(?<id>.*)\]:\s*(?<topic>.*)(\.md)/g, '[$<id>]: /topics/$<topic>'],
  [/\]\(\/topics\/(?<url>http:\/\/.*?\))/g, ']($<url>'],
  [/\[(?<id>.*)\} (?<url>https:\/\/.*)/g, '[$<id>]: $<url>'],
];

const COMMAND_RULES: Rule[] = [
  [/\]\(\.\.\/topics\/(?<fname>.*?).md#(?<hash>.*?)\)/g, '](/topics/$<fname>#$<hash>)'],
  [/\]\(\.\.\/topics\/(?<fname>.*?).md\)/g, '](/topics/$<fname>)'],
  [/\[(?<ref>.*?)\]:\s+\.\.\/topics\/(?<fname>.*?).md/g, '[$<ref>]: /topics/$<fname>'],
  [/\]\((?<fname>[\w.-]*?)\.md#(?<hash>.*?)\)/g, '](/commands/$<fname>#$<hash>)'],
  [/\]\((?<fname>[\w.-]*?)\.md\)/g, '](/commands/$<fname>)'],
  [/\[(?<ref>.*?)\]:\s+(?<fname>[\w.-]*?).md/g, '[$<ref>]: /commands/$<fname>'],
];

const apply = (rules: Rule[], s: string) => rules.reduce((acc, [re, rep]) => acc.replace(re, rep), s);

/** fix_links_docs: rewrite relative links in a topic's Markdown to site URLs. */
export const fixLinksDocs = (markdown: string) => apply(DOCS_RULES, markdown);
/** fix_links_command: same for a command description. */
export const fixLinksCommand = (markdown: string) => apply(COMMAND_RULES, markdown);

/** heading_links: add a "#" link to every h2/h3 that has an id. */
export const headingLinks = (html: string) =>
  html.replace(
    /<h(?<level>[23]) id="(?<id>[^"]+)">(?<text>.*?)<\/h[23]>/g,
    '<h$<level> id="$<id>">$<text><a class="heading-link" href="#$<id>" aria-label="Link to this section">#</a></h$<level>>',
  );

/** Tera's escape_html. */
export const escapeHtml = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');

/** Port of the arguments_parse component: the usage line of a command. Returns HTML (names escaped). */
export function argumentsParse(args: any[] | undefined, separator = ''): string {
  let out = '';
  (args ?? []).forEach((a, i, arr) => {
    let start = '';
    let end = '';
    if (a.optional === true) {
      start = '[';
      end = ']';
    } else if (a.type && a.type === 'oneof') {
      start = '〈';
      end = '〉';
    }
    const tok = a.type && a.token ? a.token : '';
    const name = a.type && a.type !== 'block' && a.type !== 'oneof' && a.type !== 'pure-token' ? a.name : '';
    let next = '';
    if (a.type && a.type === 'oneof') {
      if (a.arguments) next = argumentsParse(a.arguments, '|');
    } else if (a.arguments) {
      next = argumentsParse(a.arguments);
    }
    const sep = separator === '|' && i !== arr.length - 1 ? ' ' + separator : '';
    const str = `${start} ${escapeHtml(tok)} ${escapeHtml(name ?? '')} ${next} ${end}${sep}`;
    out += `${str}\n        `;
    if (a.multiple) out += `\n            [ ${str} ... ]\n        `;
  });
  return out;
}
