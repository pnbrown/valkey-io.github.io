// Documentation menu: port of templates/macros/nav.html (nav_merged, nav_command_index, nav_command_map,
// nav_command_location, nav_topic_location, nav_pager, nav_topic_title).
import fs from 'node:fs';
import path from 'node:path';
import { parse as parseYaml } from 'yaml';
import { getCollection } from 'astro:content';
import { paths, navSources } from './paths.mjs';

export interface NavTopic { topic: string; title: string; commands: string[]; source: string }
export interface NavSection { id: string; title: string; source: string; landing: string; commands: string[]; topics: NavTopic[] }
export interface CommandIndexEntry { name: string; container: string; group: string; slug: string }
export interface MenuCommand { name: string; slug: string }
export interface NavLocation { section: string; title: string; landing: string; topic: string }

const readYaml = (file: string): any => {
  try {
    return parseYaml(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
};
export const readJsonFile = (file: string): any => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
};

let topicsCache: Promise<Map<string, any>> | undefined;
/** slug -> topic entry (without the "index" landing text) */
export function getTopics() {
  return (topicsCache ??= getCollection('topics').then((all) => new Map(all.filter((e) => e.id !== 'index').map((e) => [e.id, e]))));
}
let commandsCache: Promise<Map<string, any>> | undefined;
export function getCommands() {
  return (commandsCache ??= getCollection('commands').then((all) => new Map(all.map((e) => [e.id, e]))));
}

/** A topic's title: its front matter title, else its slug (nav_topic_title). */
export async function topicTitle(slug: string, title = ''): Promise<string> {
  if (title) return title;
  const t = (await getTopics()).get(slug);
  if (!t || !t.data.hasFrontmatter) return slug;
  return (t.data.title ?? slug).trim();
}

let navCache: Promise<NavSection[]> | undefined;
export function getNav(): Promise<NavSection[]> {
  return (navCache ??= buildNav());
}

async function buildNav(): Promise<NavSection[]> {
  let core = readYaml(paths.navPath);
  if (!core) return [];
  core = (core as any[]).filter((s) => s?.id);
  const existing = new Set((await getTopics()).keys());

  const sources: { name: string; entries: any[] }[] = [];
  for (const name of navSources) {
    const entries = readYaml(path.join(paths.navSourcesDir, `${name}.yml`));
    if (entries) sources.push({ name, entries });
  }

  const coreIds = core.map((s: any) => s.id);
  const ordered: { section: any; source: string }[] = [];
  for (const section of core) {
    ordered.push({ section, source: 'valkey' });
    for (const s of sources) for (const item of s.entries) if (item?.id && item?.after === section.id) ordered.push({ section: item, source: s.name });
  }
  for (const s of sources) for (const item of s.entries) if (item?.id && !coreIds.includes(item?.after)) ordered.push({ section: item, source: s.name });

  const sections: NavSection[] = [];
  for (const o of ordered) {
    const entries: { entry: any; source: string }[] = (o.section.topics ?? []).map((e: any) => ({ entry: e, source: o.source }));
    for (const s of sources) for (const item of s.entries) if (item?.section === o.section.id) for (const e of item.topics ?? []) entries.push({ entry: e, source: s.name });
    const topics: NavTopic[] = [];
    for (const x of entries) {
      if (typeof x.entry === 'string') {
        if (existing.has(x.entry)) topics.push({ topic: x.entry, title: '', commands: [], source: x.source });
      } else if (x.entry?.topic && existing.has(x.entry.topic)) {
        topics.push({ topic: x.entry.topic, title: x.entry.title ?? '', commands: x.entry.commands ?? [], source: x.source });
      }
    }
    const landingOk = o.section.landing && existing.has(o.section.landing);
    const cmds: string[] = o.section.commands ?? [];
    if (topics.length || landingOk || cmds.length || o.section.id === 'command-reference') {
      sections.push({ id: o.section.id, title: o.section.title, source: o.source, landing: landingOk ? o.section.landing : '', commands: cmds, topics });
    }
  }
  return sections;
}

let indexCache: Promise<CommandIndexEntry[]> | undefined;
/** All commands that have a page (nav_command_index). */
export function getCommandIndex(): Promise<CommandIndexEntry[]> {
  return (indexCache ??= getCommands().then((m) => {
    const out: CommandIndexEntry[] = [];
    for (const e of m.values()) {
      if (!e.data.command) continue;
      const container = e.data.container;
      out.push({ name: `${container} ${e.data.name}`.trim().toUpperCase(), container, group: e.data.group, slug: e.id });
    }
    return out;
  }));
}

/** Where a command belongs in the menu (nav_command_location). */
export function commandLocation(nav: NavSection[], name: string, container: string, group: string): NavLocation {
  let byName: NavLocation | undefined;
  let byContainer: NavLocation | undefined;
  let byGroup: NavLocation | undefined;
  for (const section of nav) {
    const targets = [{ topic: section.landing, commands: section.commands }, ...section.topics];
    for (const t of targets) {
      const loc = { section: section.id, title: section.title, landing: section.landing, topic: t.topic };
      if (t.commands.includes(name)) byName = loc;
      if (container && t.commands.includes(container)) byContainer = loc;
      if (group && t.commands.includes(group)) byGroup = loc;
    }
  }
  return byName ?? byContainer ?? byGroup ?? { section: '', title: '', landing: '', topic: '' };
}

/** The documented commands of every menu entry (nav_command_map). */
export function commandMap(nav: NavSection[], index: CommandIndexEntry[]): Record<string, MenuCommand[]> {
  const claims = new Map<string, string>();
  for (const section of nav) {
    const sectionKey = section.landing ? section.landing : `section:${section.id}`;
    for (const c of section.commands) claims.set(c, sectionKey);
    for (const entry of section.topics) for (const c of entry.commands) claims.set(c, entry.topic);
  }
  const map: Record<string, MenuCommand[]> = {};
  const sorted = [...index].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const c of sorted) {
    let key = '';
    if (claims.has(c.name)) key = claims.get(c.name)!;
    else if (c.container && claims.has(c.container)) key = claims.get(c.container)!;
    else if (c.group && claims.has(c.group)) key = claims.get(c.group)!;
    if (key) (map[key] ??= []).push({ name: c.name, slug: c.slug });
  }
  return map;
}

/** Where a topic is in the menu (nav_topic_location). */
export function topicLocation(nav: NavSection[], slug: string) {
  let found = { section: '', title: '', landing: '' };
  for (const s of nav) if (s.landing === slug || s.topics.some((t) => t.topic === slug)) found = { section: s.id, title: s.title, landing: s.landing };
  return found;
}

/** Previous and next topic in menu order (nav_pager). */
export function pagerOrder(nav: NavSection[], slug: string) {
  const order: string[] = [];
  for (const s of nav) {
    if (s.landing) order.push(s.landing);
    order.push(...s.topics.map((t) => t.topic));
  }
  const i = order.indexOf(slug);
  return { prev: i > 0 ? order[i - 1] : '', next: i >= 0 && i + 1 < order.length ? order[i + 1] : '' };
}
