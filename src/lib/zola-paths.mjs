// Reproduces how Zola turns a content file path into a URL path, so every URL stays the same.
// Date prefixes (YYYY-MM-DD-) on file or folder names are dropped from the slug.
const DATE_PREFIX = /^(\d{4}-\d{2}-\d{2})(?:T[\d:.+Z-]+)?[_-]/;

/** Zola "safe" slugify: keep case and unicode, replace characters that are unsafe in a path. */
export function safeSlug(s) {
  return s.replace(/[<>:"/\\|?*]/g, '-');
}
export function stripDate(name) {
  return name.replace(DATE_PREFIX, '');
}
export function dateFromName(name) {
  const m = name.match(DATE_PREFIX);
  return m ? m[1] : undefined;
}

/**
 * @param {string} rel path under content/, without extension, using "/" (e.g. "blog/2024-04-12-hello-world",
 *   "blog/2025-09-30-hash-fields-expiration/index", "events/_index").
 * @param {{slug?: string, path?: string}} fm front matter overrides
 * @returns {string} URL path with leading and trailing slash
 */
export function urlForContent(rel, fm = {}) {
  if (fm.path) return '/' + fm.path.replace(/^\/+|\/+$/g, '') + '/';
  const parts = rel.split('/');
  const last = parts.pop();
  if (last === '_index') return parts.length ? '/' + parts.map(safeSlug).join('/') + '/' : '/';
  if (last === 'index') {
    const dir = parts.pop();
    if (dir === undefined) return '/'; // a root index.md has no folder to name it
    const slug = fm.slug ?? safeSlug(stripDate(dir));
    return '/' + [...parts.map(safeSlug), slug].join('/') + '/';
  }
  const slug = fm.slug ?? safeSlug(stripDate(last));
  return '/' + [...parts.map(safeSlug), slug].join('/') + '/';
}
/** Directory a colocated page's assets are served from, e.g. "blog/hash-fields-expiration" */
export function assetDirFor(relDir) {
  const parts = relDir.split('/');
  const dir = parts.pop();
  return [...parts.map(safeSlug), safeSlug(stripDate(dir))].join('/');
}
