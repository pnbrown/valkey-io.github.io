import { SITE_URL } from '../lib/content';
// Port of Zola's root feed (generate_feeds = true): /atom.xml, entries are the blog posts.
import { atomFeed } from '../lib/blog';

export async function GET() {
  const body = await atomFeed({ feedUrl: `${SITE_URL}/atom.xml` });
  return new Response(body, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
}
