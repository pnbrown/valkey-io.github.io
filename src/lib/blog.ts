// Helpers shared by the blog templates: raw dates (as Zola printed them), image resizing, lead post, feeds.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getPages, getPage, getSectionPages, type Page, SITE_URL } from './content';
import { rawDateOf } from './frontmatter.mjs';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The `date:` value as written in the front matter (Zola printed `{{ page.date }}` this way). */
export function rawDate(page: Page): string {
  const file = (page.entry as any).filePath as string | undefined;
  if (file) {
    try {
      const raw = rawDateOf(fs.readFileSync(path.resolve(file), 'utf8'));
      if (raw) return raw;
    } catch {}
  }
  return page.date?.toISOString().replace(/\.000Z$/, 'Z') ?? '';
}

/** Date parts from the raw string, read as UTC like Zola does for naive dates. */
export function dateParts(raw: string) {
  const m = /(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}):(\d{2}))?/.exec(raw);
  if (!m) return undefined;
  return { y: +m[1], mo: +m[2], d: +m[3], h: +(m[4] ?? 0), mi: +(m[5] ?? 0), s: +(m[6] ?? 0) };
}
const p2 = (n: number) => String(n).padStart(2, '0');
/** Zola `date(format="%b %-d, %Y")` */
export function fmtShort(raw: string) {
  const p = dateParts(raw);
  return p ? `${MONTHS[p.mo - 1].slice(0, 3)} ${p.d}, ${p.y}` : raw;
}
/** Zola `date(format="%B %-d, %Y")` */
export function fmtLong(raw: string) {
  const p = dateParts(raw);
  return p ? `${MONTHS[p.mo - 1]} ${p.d}, ${p.y}` : raw;
}
/** Zola `date(format="%Y-%m-%d")` */
export function fmtIso(raw: string) {
  const p = dateParts(raw);
  return p ? `${p.y}-${p2(p.mo)}-${p2(p.d)}` : raw;
}
/** Zola `date(format="%Y-%m-%dT%H:%M:%S%:z")` */
export function fmtAtom(raw: string) {
  const p = dateParts(raw);
  return p ? `${p.y}-${p2(p.mo)}-${p2(p.d)}T${p2(p.h)}:${p2(p.mi)}:${p2(p.s)}+00:00` : raw;
}

export const blogTypeOf = (page: Page): string[] => page.data.taxonomies?.blog_type ?? [];

/** Blog posts, newest first (section.pages of /blog/). */
export const getBlogPosts = () => getSectionPages('/blog/');

/** The lead post: newest with extra.featured == true, else newest. */
export function pickLead(posts: Page[]) {
  const featured = posts.filter((p) => p.extra?.featured === true);
  return { featured: featured.length > 0, lead: featured.length ? featured[0] : posts[0] };
}

export function initials(title: string) {
  const words = title.split(' ');
  return words[0].slice(0, 1) + (words.length > 1 ? words[words.length - 1].slice(0, 1) : '');
}

/** blog_type terms like Zola's taxonomy: unique, ordered by slug. */
export async function blogTypeTerms(): Promise<string[]> {
  const seen = new Set<string>();
  for (const p of await getPages()) for (const t of blogTypeOf(p)) seen.add(t);
  return [...seen].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
}

// ---- images -------------------------------------------------------------------------------------

export interface ImageJob { file: string; width: number; height: number }
const exists = (f: string) => { try { return fs.statSync(f).isFile(); } catch { return false; } };

/** Source file of `post.extra.featured_image` (static/ or the colocated content folder), if it exists. */
export function featuredImageFile(post: Page): string | undefined {
  const src: string = post.extra.featured_image ?? '';
  if (!src || src.includes('.svg')) return undefined;
  const candidates = [path.resolve('static' + src)];
  if (post.colocatedDir && src.includes(post.url)) candidates.unshift(path.resolve('content', post.colocatedDir, src.replace(post.url, '')));
  return candidates.find(exists);
}
export function photoFile(photo: string | undefined): string | undefined {
  if (!photo) return undefined;
  const f = path.resolve('static' + photo);
  return exists(f) ? f : undefined;
}
/** URL of the resized copy emitted by src/pages/processed_images/blog/[name].webp.ts */
export function resizedUrl(job: ImageJob): string {
  const st = fs.statSync(job.file);
  const h = crypto.createHash('sha1').update(`${job.file}:${job.width}x${job.height}:${st.size}`).digest('hex').slice(0, 16);
  return `/processed_images/blog/${h}.webp`;
}

/** Every resized image the blog templates ask for (the lead image and the first three authors' avatars). */
export async function allImageJobs(): Promise<Map<string, ImageJob>> {
  const jobs = new Map<string, ImageJob>();
  const posts = await getBlogPosts();
  const { lead } = pickLead(posts);
  if (lead) {
    const file = featuredImageFile(lead);
    if (file) { const job = { file, width: 1200, height: 675 }; jobs.set(resizedUrl(job), job); }
  }
  for (const post of posts) {
    for (const a of (post.data.authors ?? []).slice(0, 3)) {
      const file = photoFile((await getPage(`authors/${a}`))?.extra.photo);
      if (file) { const job = { file, width: 64, height: 64 }; jobs.set(resizedUrl(job), job); }
    }
  }
  return jobs;
}

// ---- feeds --------------------------------------------------------------------------------------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

/** Port of templates/atom.xml. `sectionId` is set for per-section feeds, undefined for the root feed. */
export async function atomFeed(opts: { feedUrl: string; sectionId?: string; sectionTitle?: string; sectionUrl?: string }) {
  const base = SITE_URL;
  const all = (await getPages()).filter((p) => !p.isSection && p.date);
  const top = (p: Page) => p.id.split('/')[0];
  const inFeed = opts.sectionId ? all.filter((p) => top(p) === opts.sectionId) : all;
  const sorted = [...inFeed].sort((a, b) => b.date!.getTime() - a.date!.getTime());
  let lastPage: Page | undefined;
  let last = 0;
  for (const p of sorted) {
    const t = (p.updated ?? p.date)!.getTime();
    if (t > last) { last = t; lastPage = p; }
  }
  const lastUpdated = lastPage ? (lastPage.updated ? lastPage.updated.toISOString().replace(/\.\d+Z$/, '+00:00') : fmtAtom(rawDate(lastPage))) : '';
  const entries = sorted.filter((p) => top(p) === 'blog' || (opts.sectionId && top(p) === opts.sectionId));
  const parts: string[] = [];
  parts.push(`<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="en">
    <title>Valkey${opts.sectionTitle ? ' - ' + esc(opts.sectionTitle) : ''}</title>
    <link rel="self" type="application/atom+xml" href="${opts.feedUrl}"/>
    <link rel="alternate" type="text/html" href="${esc(opts.sectionUrl ? base + opts.sectionUrl : base)}"/>

    <generator uri="https://astro.build/">Astro</generator>
    ${lastUpdated ? `<updated>${lastUpdated}</updated>` : ''}
    <id>${opts.feedUrl}</id>`);
  for (const p of entries) {
    const link = base + p.url;
    const published = fmtAtom(rawDate(p));
    const updated = p.updated ? p.updated.toISOString().replace(/\.\d+Z$/, '+00:00') : published;
    const authors = (p.data.authors ?? []).length ? p.data.authors! : ['Unknown'];
    const content = (p.entry as any).rendered?.html ?? '';
    parts.push(`    <entry xml:lang="en">
        <title>${esc(p.title)}</title>
        <published>${published}</published>
        <updated>${updated}</updated>
${authors.map((a) => `        <author>
          <name>
            ${esc(a)}
          </name>
        </author>`).join('\n')}
        <link rel="alternate" type="text/html" href="${link}"/>
        <id>${link}</id>
        <content type="html" xml:base="${link}">${esc(content)}</content>
    </entry>`);
  }
  parts.push('</feed>\n');
  return parts.join('\n');
}
