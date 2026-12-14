// A link to a page with options in its address, such as /benchmarks/gaia/?pool=all or /benchmarks/?area=a:code.
//
// A search engine counts an address with options as another page. It fetches that copy too, and it only learns
// from the copy's canonical tag that the page is one it already has. The catalog has thousands of these links, so
// the copies crowd the real pages out of the crawl. The href here names the page alone, which is what a crawler
// reads, and data-q holds the options. The script in src/layouts/Base.astro puts the options back into the
// address when a reader points at the link, focuses it or touches it, before a click or "Copy link" reads it.
//
// Use it wherever a link inside the site carries a query: <a {...qlink(`/benchmarks/${id}/?pool=all`)}>.

export interface QLink {
  href: string;
  'data-q'?: string;
}

export function qlink(href: string): QLink {
  const m = href.match(/^([^?#]*)\?([^#]*)(#.*)?$/);
  if (!m || !m[2]) return { href };
  return { href: m[1] + (m[3] ?? ''), 'data-q': m[2] };
}
