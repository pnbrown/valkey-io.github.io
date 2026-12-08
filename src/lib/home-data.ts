// Shared helpers for the home / community / participants / performance templates.
import fs from 'node:fs';
import path from 'node:path';
import { Marked } from 'marked';
import { zolaSlug } from './rehype-zola-slugs.mjs';
import sharp from 'sharp';
import { parse as parseYaml } from 'yaml';
import { parse as parseToml } from 'smol-toml';

const root = () => process.cwd();

/** Zola's `markdown` filter (block mode, wraps in <p>). */
export const md = (s: string | undefined | null): string => {
  if (!s) return '';
  // Zola gives every heading in rendered Markdown an id built the same way as for pages.
  const seen = new Set<string>();
  const m = new Marked({
    renderer: {
      heading(token) {
        const inner = this.parser.parseInline(token.tokens);
        let id = zolaSlug(inner.replace(/<[^>]*>/g, ''));
        if (id && seen.has(id)) { let n = 1; while (seen.has(`${id}-${n}`)) n++; id = `${id}-${n}`; }
        if (id) seen.add(id);
        return `<h${token.depth}${id ? ` id="${id}"` : ''}>${inner}</h${token.depth}>\n`;
      },
    },
  });
  return m.parse(String(s), { async: false }) as string;
};

export interface Participant {
  name: string;
  link?: string;
  image?: { path?: string; strip?: string; alt?: string };
  company?: string;
  offering?: string;
}

export function loadParticipants(sorted = false): Participant[] {
  const list = parseYaml(fs.readFileSync(path.join(root(), '_data/participants.yml'), 'utf8')) as Participant[];
  return sorted ? [...list].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) : list;
}

export function loadPerf(): { sections: Array<{ title: string; iframe_url?: string; description?: string; methodology?: string }> } {
  return parseToml(fs.readFileSync(path.join(root(), '_data/perf.toml'), 'utf8')) as any;
}

/** Zola's load_data for a text file, relative to the repo root. */
export function loadText(file: string): string {
  return fs.readFileSync(path.join(root(), file.replace(/^\//, '')), 'utf8');
}

/** Tera's `truncate(length=n)`: cut to n chars and append an ellipsis when longer. */
export const truncate = (s: string, n: number) => {
  const chars = Array.from(s);
  return chars.length > n ? chars.slice(0, n).join('') + '…' : s;
};

export const longDate = (d: Date) =>
  d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

const staticFile = (url: string) => path.join(root(), 'static', url.replace(/^\//, ''));

/** Port of the `logo_height` macro: height from a 210px width budget, clamped to 22..44, 24 when unknown. */
export async function logoHeight(src: string): Promise<number> {
  try {
    const m = await sharp(staticFile(src)).metadata();
    if (m.width && m.height && m.height > 0) {
      const h = 210 / (m.width / m.height);
      if (h > 44) return 44;
      if (h < 22) return 22;
      return Math.round(h);
    }
  } catch {}
  return 24;
}

/** Zola `resize_image(op="fit_width")` replacement; the file itself is produced by pages/processed_images/community. */
export async function fitWidthThumb(src: string, width: number) {
  const m = await sharp(staticFile(src)).metadata();
  const h = Math.round(((m.height ?? 0) * width) / (m.width ?? 1));
  const base = path.basename(src).replace(/\.[^.]+$/, '');
  const ext = path.extname(src).slice(1);
  return { url: `/processed_images/community/${base}-${width}w.${ext}`, width, height: h, src };
}
