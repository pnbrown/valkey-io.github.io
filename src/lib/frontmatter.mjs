// Reads the front matter of a Markdown file the way Zola did: TOML between +++ fences, or YAML between ---.
// Posts and pages are written in TOML; author bios use YAML. Astro's own loader reads both, this is for the
// few places that need the raw front matter outside it (redirect aliases, the date exactly as written).
import { parse as parseToml } from 'smol-toml';
import { parse as parseYaml } from 'yaml';

/** @returns {{ kind: 'toml' | 'yaml', text: string } | null} the raw front matter block */
export function frontMatterBlock(source) {
  const m = /^\s*(\+\+\+|---)[ \t]*\r?\n([\s\S]*?)\r?\n?\1[ \t]*(?:\r?\n|$)/.exec(source);
  return m ? { kind: m[1] === '+++' ? 'toml' : 'yaml', text: m[2] } : null;
}

/** Parsed front matter, or `{}` when the file has none. */
export function parseFrontMatter(source) {
  const block = frontMatterBlock(source);
  if (!block) return {};
  return (block.kind === 'toml' ? parseToml(block.text) : parseYaml(block.text)) ?? {};
}

/** The `date` value as written (e.g. "2024-05-01 01:01:01" or "2026-11-06"), for Zola-style date printing. */
export function rawDateOf(source) {
  const block = frontMatterBlock(source);
  if (!block) return undefined;
  const re = block.kind === 'toml' ? /^date\s*=\s*['"]?([^'"\r\n#]+?)['"]?\s*(?:#.*)?$/m : /^date:\s*['"]?([^'"\r\n]+?)['"]?\s*$/m;
  return re.exec(block.text)?.[1].trim();
}
