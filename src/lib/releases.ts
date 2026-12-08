// Helpers shared by the download templates (port of the Tera logic in templates/download*.html, release-*.html).
import { getSection, getSectionPages, type Page } from './content';

const num = (s: string | undefined) => parseInt(s ?? '', 10) || 0;
const tagParts = (tag: string) => String(tag).split('.');
/** "9.0.4-rc1" -> "9.0" */
export const lineOf = (tag: string) => tagParts(tag).slice(0, 2).join('.');
/** Sort key used by Zola templates: major * 1000 + minor */
export const versionKey = (v: string) => num(tagParts(v)[0]) * 1000 + num(tagParts(v)[1]);
export const isPrerelease = (tag: string) => /-/.test(String(tag));
export { newerFirst } from './release-tags.mjs';

/** Zola `sort(attribute="date") | reverse` (stable ascending sort, then reversed). */
export function newestFirst(pages: Page[]): Page[] {
  return [...pages].sort((a, b) => (a.date?.getTime() ?? 0) - (b.date?.getTime() ?? 0)).reverse();
}

export async function getReleasePages(): Promise<Page[]> {
  const section = await getSection('download/releases/_index.md');
  return getSectionPages(section!.url);
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
/** Zola `date(format="%B %-d, %Y")` (UTC) */
export const longDate = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
/** Zola `date(format="%Y-%m-%d")` (UTC) */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);
