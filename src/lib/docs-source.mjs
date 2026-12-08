// Plain file-system helpers over the documentation sources (see paths.mjs). Shared by the content loaders
// and by astro.config.mjs (redirects), so this file must stay free of astro:* imports.
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { paths, commandJsonSources } from './paths.mjs';

/** Base names of the *.md files directly inside `dir`, sorted. */
export function listMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.md'))
    .map((f) => f.slice(0, -3))
    .sort();
}

/** Topic slugs (everything in topics/ except index.md, which is the /topics/ landing text). */
export const topicSlugs = () => listMarkdown(paths.topicsDir).filter((t) => t !== 'index');
export const commandSlugs = () => listMarkdown(paths.commandDocsDir).filter((c) => c !== 'index');

/** { file, repo } of the first command JSON source that has <slug>.json. */
export function findCommandJson(slug) {
  for (const s of commandJsonSources) {
    const file = path.join(s.dir, `${slug}.json`);
    if (fs.existsSync(file)) return { file, repo: s.repo };
  }
  return undefined;
}

/**
 * Port of the extract_frontmatter / extract_markdown components (templates/macros/docs.html):
 * split on "---"; front matter only if the file starts with it.
 */
export function splitFrontmatter(content) {
  const parts = content.split('---');
  let fm = '';
  if (parts.length >= 3 && parts[0].length === 0) {
    // Zola 0.23's YAML parser rejected top-level keys indented by one space; strip one leading space.
    fm = parts[1].replace(/^ (\S)/gm, '$1').trim();
  }
  const hasFrontmatter = fm.length > 0;
  return {
    hasFrontmatter,
    frontmatter: fm,
    body: hasFrontmatter ? parts.slice(2).join('---') : content,
  };
}

export function parseFrontmatter(fm) {
  try {
    const v = parseYaml(fm);
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
