// robots.txt: every page may be crawled. The hover-card files under /peek/ and the two search indexes are
// data for the page scripts, and /indexnow/ holds the page lists for the IndexNow step (scripts/lib/indexnow.ts).
// None of them are pages, so crawlers skip them.
//
// An address with a query is a page a crawler already has, opened with an option set: a filter on a table, a pool
// on a benchmark page, a pair on Compare, a line on Progress. Each one costs a fetch, and Google spent about
// two-thirds of its early crawl on Compare pairs alone, so crawlers skip these forms and keep the pages. Links
// inside the site no longer show them to a crawler (src/lib/qlink.ts). The rules cover the ones it found before.
// Every other page stays open with a query, so a link from another site that adds a campaign tag still counts for
// the page it names.
// The sitemap comes from @astrojs/sitemap.
import type { APIRoute } from 'astro';

/** Pages that read options from the address. */
const OPTION_PAGES = ['/benchmarks/', '/arenas/', '/compare/', '/progress/', '/audits/data/'];

export const GET: APIRoute = ({ site }) =>
  new Response(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /peek/',
      'Disallow: /search.json',
      'Disallow: /search-words.json',
      'Disallow: /indexnow/',
      ...OPTION_PAGES.map((page) => `Disallow: ${page}?`),
      // the pool on a benchmark page: /benchmarks/gaia/?pool=all
      'Disallow: /*?pool=',
      '',
      `Sitemap: ${new URL('/sitemap-index.xml', site)}`,
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
