// Where the documentation sources live. Zola read them through symlinks created by
// build/init-topics.sh and build/init-commands.sh (build-topics, build-command-json, ...);
// Astro reads the sibling checkouts directly. Override any location with an env var.
//
//   VALKEY_DOC_DIR            default ../valkey-doc            (topics/, commands/, nav.yml, modules-nav/, groups.json, modules.json, ...)
//   VALKEY_DIR                default ../valkey                (src/commands/*.json)
//   VALKEY_BLOOM_DIR          default ../valkey-bloom          (src/commands/*.json)
//   VALKEY_JSON_DIR           default ../valkey-json           (src/commands/*.json)
//   VALKEY_SEARCH_DIR         default ../valkey-search         (src/commands/*.json)
//   VALKEY_LARGE_OBJECT_DIR   default ../valkey-large-object   (src/commands/*.json)
//   VALKEY_COMMAND_ALIASES    1 = always emit uppercase command redirects (/commands/GET/), 0 = never;
//                             unset = only on case-sensitive file systems (see build/init-commands.sh)
//
// Relative values are resolved against the repo root (the working directory of `astro build`).
import path from 'node:path';

const root = process.cwd();
const dir = (env, fallback) => path.resolve(root, process.env[env] || fallback);

export const docDir = dir('VALKEY_DOC_DIR', '../valkey-doc');

/** Command JSON directories, in lookup order (the first one with <command>.json wins). */
export const commandJsonSources = [
  { repo: 'valkey', dir: path.join(dir('VALKEY_DIR', '../valkey'), 'src/commands') },
  { repo: 'valkey-bloom', dir: path.join(dir('VALKEY_BLOOM_DIR', '../valkey-bloom'), 'src/commands') },
  { repo: 'valkey-json', dir: path.join(dir('VALKEY_JSON_DIR', '../valkey-json'), 'src/commands') },
  { repo: 'valkey-search', dir: path.join(dir('VALKEY_SEARCH_DIR', '../valkey-search'), 'src/commands') },
  { repo: 'valkey-large-object', dir: path.join(dir('VALKEY_LARGE_OBJECT_DIR', '../valkey-large-object'), 'src/commands') },
];

export const paths = {
  topicsDir: path.join(docDir, 'topics'),
  commandDocsDir: path.join(docDir, 'commands'),
  navPath: path.join(docDir, 'nav.yml'),
  navSourcesDir: path.join(docDir, 'modules-nav'),
  groupsJson: path.join(docDir, 'groups.json'),
  modulesJson: path.join(docDir, 'modules.json'),
  resp2RepliesJson: path.join(docDir, 'resp2_replies.json'),
  resp3RepliesJson: path.join(docDir, 'resp3_replies.json'),
  /** Per-topic extra front matter (aliases), TOML. Part of this repo. */
  customFrontmatterDir: path.resolve(root, 'build/custom-frontmatter/topics'),
};

// Site settings that used to live in config.toml [extra] / [extra.slug_source_exceptions]
/** Topic slug -> source file name (without .md) when they differ. */
export const slugSourceExceptions = { 'valkey-conf': 'valkey.conf' };
/** Menu files merged into nav.yml, in this order (modules-nav/<name>.yml). */
export const navSources = ['valkey-bloom', 'valkey-json', 'valkey-search', 'valkey-ldap', 'valkey-bundle', 'valkey-large-object'];
/** Topics shown with a "This page is under review" note (by URL path). */
export const reviewList = ['/topics/distlock/'];
/** Links to pages outside the documentation. `after`: after that section; `in`: last entry inside it. */
export const docsMenuLinks = [
  { title: 'Clients', url: '/clients/', in: 'client-development' },
  { title: 'Integrations', url: '/integrations/', in: 'client-development' },
  { title: 'Valkey Admin', url: 'https://valkey-admin.valkey.io/', in: 'getting-started' },
];
/** Labels next to menu entries from other sources, by source name. */
export const navBadges = {
  'valkey-bloom': 'module',
  'valkey-json': 'module',
  'valkey-search': 'module',
  'valkey-ldap': 'module',
  'valkey-large-object': 'module',
};
