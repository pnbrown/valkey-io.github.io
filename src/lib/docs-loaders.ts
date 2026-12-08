// Content-collection loaders for the documentation: `topics` (valkey-doc/topics/*.md) and
// `commands` (valkey-doc/commands/*.md + the command JSON of valkey and its modules).
// They replace build/init-topics.sh and build/init-commands.sh: no stub files, no symlinks.
import fs from 'node:fs';
import path from 'node:path';
import type { Loader } from 'astro/loaders';
import { paths, slugSourceExceptions } from './paths.mjs';
import { topicSlugs, commandSlugs, findCommandJson, splitFrontmatter, parseFrontmatter } from './docs-source.mjs';
import { fixLinksDocs, fixLinksCommand } from './docs-links';

const readJson = (file: string) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
};

// CI sets REQUIRE_DOCS=1, so a missing or moved docs checkout fails the build instead of deploying a site
// without its documentation. Locally the site still builds without the checkouts.
function requireDocs(kind: string, count: number, dir: string) {
  if (count === 0 && process.env.REQUIRE_DOCS) {
    throw new Error(`No ${kind} found in ${dir}. Check out valkey-doc and the command repos next to this repo, or unset REQUIRE_DOCS.`);
  }
}

export function topicsLoader(): Loader {
  return {
    name: 'valkey-doc-topics',
    load: async ({ store, renderMarkdown, generateDigest, watcher }) => {
      store.clear();
      watcher?.add(paths.topicsDir);
      for (const slug of ['index', ...topicSlugs()]) {
        const file = path.join(paths.topicsDir, `${slugSourceExceptions[slug as keyof typeof slugSourceExceptions] ?? slug}.md`);
        if (!fs.existsSync(file)) continue;
        const content = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''); // Zola's read_file drops a BOM
        const { hasFrontmatter, frontmatter, body } = splitFrontmatter(content);
        const fm = hasFrontmatter ? parseFrontmatter(frontmatter) : {};
        const fixed = fixLinksDocs(body);
        store.set({
          id: slug,
          data: {
            slug,
            hasFrontmatter,
            title: fm.title != null ? String(fm.title).trim() : undefined,
            description: fm.description != null ? String(fm.description) : undefined,
            /** body markdown after link fixing, only to detect a leading "# " heading */
            startsWithH1: body.trim().startsWith('# '),
          },
          body: fixed,
          rendered: await renderMarkdown(fixed),
          digest: generateDigest(content),
        });
      }
      requireDocs('documentation topics', store.keys().filter((k) => k !== 'index').length, paths.topicsDir);
    },
  };
}

export function commandsLoader(): Loader {
  return {
    name: 'valkey-doc-commands',
    load: async ({ store, renderMarkdown, generateDigest, watcher }) => {
      store.clear();
      watcher?.add(paths.commandDocsDir);
      const resp2 = readJson(paths.resp2RepliesJson);
      const resp3 = readJson(paths.resp3RepliesJson);
      const md = async (s: string) => (await renderMarkdown(s)).html;
      for (const slug of commandSlugs()) {
        const descFile = path.join(paths.commandDocsDir, `${slug}.md`);
        const description = fs.readFileSync(descFile, 'utf8').replace(/^\uFEFF/, '');
        const src = findCommandJson(slug);
        const json = src ? readJson(src.file) : undefined;
        const key: string | undefined = json ? Object.keys(json)[0] : undefined;
        const obj = key ? json[key] : undefined;

        let title: string | undefined;
        let name: string | undefined;
        let container = '';
        let group = '';
        let deprecated = '';
        let descriptionHtml = '';
        let replacedByHtml = '';
        let history: [string, string][] = [];
        let respHtml: { same?: string; resp2?: string; resp3?: string } | undefined;
        if (obj) {
          name = key;
          container = String(obj.container ?? '').toUpperCase();
          group = obj.group ?? '';
          title = (obj.container ? `${obj.container} ${key}` : key!).toUpperCase();
          if (obj.deprecated_since && (title === 'SLAVEOF' || title === 'CLUSTER SLAVES')) deprecated = 'Deprecated';
          if (obj.replaced_by) replacedByHtml = await md(String(obj.replaced_by));
          if (obj.history) history = await Promise.all(obj.history.map(async (h: string[]) => [String(h[0]), await md(String(h[1]))] as [string, string]));
          const r2 = resp2?.[title];
          const r3 = resp3?.[title];
          if (resp2 && resp3 && r2 && r2.length && r3 && r3.length) {
            const j2 = r2.join('\n\n');
            const j3 = r3.join('\n\n');
            if (j2 === j3) respHtml = { same: await md(fixLinksCommand(j2)) };
            else respHtml = { resp2: await md(fixLinksCommand(j2)), resp3: await md(fixLinksCommand(j3)) };
          }
        }
        descriptionHtml = (await renderMarkdown(fixLinksCommand(description))).html;

        store.set({
          id: slug,
          data: {
            slug,
            title,
            name,
            container,
            group,
            source: src?.repo,
            command: obj,
            deprecated,
            replacedByHtml,
            history,
            respHtml,
            descriptionHtml,
          },
          digest: generateDigest(description + (src ? fs.readFileSync(src.file, 'utf8') : '')),
        });
      }
      requireDocs('commands', store.keys().length, paths.commandDocsDir);
    },
  };
}
