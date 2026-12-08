// Zola-style views over the `content` collection: pages, sections, URLs, sorting.
import { getCollection, type CollectionEntry } from 'astro:content';
import { urlForContent, dateFromName, stripDate } from './zola-paths.mjs';

export type Entry = CollectionEntry<'content'>;

export interface Page {
  entry: Entry;
  /** content-relative id without extension, e.g. "blog/2024-04-12-hello-world" */
  id: string;
  /** URL path with leading and trailing slash, e.g. "/blog/hello-world/" */
  url: string;
  isSection: boolean;
  /** URL of the section this page belongs to (for a section page: its own URL) */
  sectionUrl: string;
  title: string;
  description?: string;
  date?: Date;
  updated?: Date;
  slug: string;
  extra: Record<string, any>;
  data: Entry['data'];
  /** Directory name for a colocated page ("blog/2025-09-30-x" for ".../index"), used to find assets */
  colocatedDir?: string;
}

export const SITE_URL = (import.meta.env.SITE ?? 'https://valkey.io').replace(/\/$/, '');
export const permalink = (url: string) => SITE_URL + url;

let cache: Page[] | undefined;

export async function getPages(): Promise<Page[]> {
  if (cache) return cache;
  const entries = await getCollection('content');
  cache = entries
    .filter((e) => !e.data.draft)
    .map((entry) => {
      const id = entry.id;
      const parts = id.split('/');
      const last = parts[parts.length - 1];
      const isSection = last === '_index';
      const url = urlForContent(id, { slug: entry.data.slug, path: entry.data.path });
      const colocated = last === 'index';
      const fileName = colocated ? parts[parts.length - 2] : last;
      const date = entry.data.date ?? (dateFromName(fileName) ? new Date(dateFromName(fileName)!) : undefined);
      const sectionUrl = isSection
        ? url
        : urlForContent([...parts.slice(0, colocated ? -2 : -1), '_index'].join('/'));
      return {
        entry,
        id,
        url,
        isSection,
        sectionUrl,
        title: entry.data.title ?? '',
        description: entry.data.description,
        date,
        updated: entry.data.updated,
        slug: entry.data.slug ?? stripDate(fileName),
        extra: entry.data.extra ?? {},
        data: entry.data,
        colocatedDir: colocated ? parts.slice(0, -1).join('/') : undefined,
      } satisfies Page;
    });
  return cache;
}

export async function getPage(id: string): Promise<Page | undefined> {
  return (await getPages()).find((p) => p.id === id.replace(/\.md$/, ''));
}
/** Section by path like "download/releases" or "download/releases/_index.md". */
export async function getSection(path: string): Promise<Page | undefined> {
  const id = path.replace(/\.md$/, '').replace(/\/?_index$/, '');
  return getPage(id ? `${id}/_index` : '_index');
}
/** Pages (not sections) directly inside a section, sorted like Zola's sort_by (date desc, title asc, none). */
export async function getSectionPages(sectionUrl: string): Promise<Page[]> {
  const all = await getPages();
  const section = all.find((p) => p.isSection && p.url === sectionUrl);
  const pages = all.filter((p) => !p.isSection && p.sectionUrl === sectionUrl);
  return sortPages(pages, section?.data.sort_by);
}
export function sortPages(pages: Page[], by?: string): Page[] {
  const out = [...pages];
  if (by === 'date') out.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
  else if (by === 'title') out.sort((a, b) => a.title.localeCompare(b.title));
  else out.sort((a, b) => a.id.localeCompare(b.id));
  return out;
}
export async function getSubsections(sectionUrl: string): Promise<Page[]> {
  const all = await getPages();
  return all.filter((p) => p.isSection && p.url !== sectionUrl && p.url.startsWith(sectionUrl) && p.url.slice(sectionUrl.length).split('/').filter(Boolean).length === 1);
}

/** Template name Zola would pick for a page: its own `template`, else the section's `page_template`. */
export async function templateFor(page: Page): Promise<string | undefined> {
  if (page.data.template) return page.data.template;
  if (page.isSection) return undefined;
  const all = await getPages();
  const section = all.find((p) => p.isSection && p.url === page.sectionUrl);
  return section?.data.page_template;
}
