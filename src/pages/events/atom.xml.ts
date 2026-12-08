import { SITE_URL } from '../../lib/content';
// Port of the section feed Zola generated for /events/ (events/_index.md has generate_feeds = true).
import { atomFeed } from '../../lib/blog';
import { getSection } from '../../lib/content';

export async function GET() {
  const section = await getSection('events');
  const body = await atomFeed({ feedUrl: `${SITE_URL}/events/atom.xml`, sectionId: 'events', sectionTitle: section?.title, sectionUrl: '/events/' });
  return new Response(body, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
}
