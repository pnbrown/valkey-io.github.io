// /llms.txt (https://llmstxt.org/): a plain-text map of the site for AI agents and search tools, built from the
// same documentation menu readers see. Sections and topics follow nav.yml from valkey-doc.
import { getNav, topicTitle } from '../lib/docs-nav';
import { getBlogPosts } from '../lib/blog';
import { SITE_URL } from '../lib/content';

export async function GET() {
  const link = (title: string, path: string, note = '') => `- [${title}](${SITE_URL}${path})${note ? `: ${note}` : ''}`;
  const out = [
    '# Valkey',
    '',
    '> Valkey is an open source (BSD) high-performance key/value datastore that supports a variety of workloads such as caching, message queues, and can act as a primary database. It is backed by the Linux Foundation.',
    '',
    '## Start here',
    '',
    link('Quick start guide', '/topics/quickstart/'),
    link('Installation', '/topics/installation/'),
    link('Command reference', '/commands/', 'every command with syntax, complexity and version history'),
    link('Documentation by topic', '/topics/'),
    link('Download', '/download/', 'releases, containers and packages'),
    link('Clients', '/clients/', 'client libraries by language'),
    '',
  ];
  for (const section of await getNav()) {
    const topics = section.topics.filter((t) => t.topic);
    if (!topics.length && !section.landing) continue;
    out.push(`## ${section.title}`, '');
    // The section's overview page comes first, as in the documentation menu.
    if (section.landing) out.push(link(await topicTitle(section.landing), `/topics/${section.landing}/`, `${section.title} overview`));
    for (const t of topics) out.push(link(await topicTitle(t.topic, t.title), `/topics/${t.topic}/`));
    out.push('');
  }
  out.push('## Optional', '');
  for (const p of (await getBlogPosts()).slice(0, 20)) out.push(link(p.title, p.url, p.description ?? ''));
  out.push('');
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
