// Redirects for documentation pages, replacing the `aliases` that build/init-topics.sh and
// build/init-commands.sh wrote into the generated Zola stub files.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parse as parseToml } from 'smol-toml';
import { paths, slugSourceExceptions } from './paths.mjs';
import { topicSlugs, commandSlugs } from './docs-source.mjs';

function caseSensitiveFs() {
  const probe = path.join(os.tmpdir(), `.valkey-case-probe-${process.pid}`);
  try {
    fs.writeFileSync(probe, '');
    return !fs.existsSync(probe.replace(/valkey-case-probe/, 'VALKEY-CASE-PROBE'));
  } catch {
    return true;
  } finally {
    fs.rmSync(probe, { force: true });
  }
}

export function collectDocsAliases() {
  const redirects = {};
  const add = (from, to) => {
    const f = '/' + from.replace(/^\/+|\/+$/g, '');
    if (f !== '/' && f + '/' !== to) redirects[f] = to;
  };

  for (const slug of topicSlugs()) {
    const target = `/topics/${slug}/`;
    const custom = path.join(paths.customFrontmatterDir, `${slug}.toml`);
    if (fs.existsSync(custom)) {
      // Custom front matter replaces the default alias, as in init-topics.sh
      const fm = parseToml(fs.readFileSync(custom, 'utf8'));
      for (const a of fm.aliases ?? []) add(a, target);
    } else {
      add(`/docs/topics/${slug}/`, target);
    }
  }
  // Slugs that differ from their source file name (extra.slug_source_exceptions)
  for (const [slug, file] of Object.entries(slugSourceExceptions)) {
    if (slug !== file && topicSlugs().includes(file)) add(`/topics/${slug}/`, `/topics/${file}/`);
  }

  // Uppercase command aliases collide with the lowercase pages on case-insensitive file systems.
  const env = process.env.VALKEY_COMMAND_ALIASES;
  const withAliases = env !== undefined && env !== '' ? env !== '0' : caseSensitiveFs();
  if (withAliases) {
    for (const c of commandSlugs()) {
      const upper = c.toUpperCase();
      if (upper !== c) add(`/commands/${upper}/`, `/commands/${c}/`);
    }
  }
  return redirects;
}
