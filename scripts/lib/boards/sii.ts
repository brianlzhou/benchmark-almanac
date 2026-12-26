import { createHash } from 'node:crypto';
import { pausedURL } from '../../../src/lib/source-pauses.ts';
import { tables, text } from '../html.ts';

export const terms = 'The publisher displays the table in public HTML. The site permits crawling in robots.txt and links no separate terms on this page.';

// A fixed report ties the printed figures to model builds and settings in its paper.
// Check the prose and cell boundaries too, since a revised report can keep the same totals.
export function fixedTables(report: string, edition: string) {
  const cells = tables(report);
  const material = [text(report), cells.map(t => t.map(row => row.map(c => c.text)))];
  if (createHash('sha256').update(JSON.stringify(material)).digest('hex') !== edition)
    throw new Error('SII: review changed report and paper profiles');
  return cells;
}

// Read just the summary. Electronics also has a loss matrix before the task appendix.
export async function aggregates(url: string, scope: 'electronics' | 'ratings' | 'sciopt'): Promise<string> {
  if (pausedURL(url)) throw new Error('Automated reads paused pending permission');
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000),
    headers: { 'user-agent': 'benchmark-almanac (+https://github.com/brianlzhou/benchmark-almanac)' } });
  if (response.status !== 200 || !response.body || !/^text\/html\b/i.test(response.headers.get('content-type') ?? '')) {
    await response.body?.cancel();
    throw new Error('SII: expected HTML report, received ' + response.status);
  }
  const reader = response.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true });
  let html = '', bytes = 0;
  try {
    while (bytes < 131072) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value.subarray(0, 131072 - bytes);
      bytes += chunk.length;
      html += decoder.decode(chunk, { stream: true });
      const first = html.match(/<section\b[^>]*\bid="leaderboard"[^>]*>[\s\S]*?<\/section>/)?.[0];
      if (!first) continue;
      if (/<script\b/i.test(first)) break;
      if (scope === 'ratings') return first;
      if (scope === 'sciopt') {
        const kpis = html.slice(0, html.indexOf(first)).match(/<dl class="kpis">[\s\S]*?<\/dl>/)?.[0];
        if (!kpis) break;
        return kpis + '\n' + first;
      }
      const end = html.search(/<section\b[^>]*\bid="tasks"/);
      if (end < 0) continue;
      const prefix = html.slice(0, end);
      const blocks = prefix.match(/<table\b[\s\S]*?<\/table>/gi) ?? [];
      if (!prefix.includes(first) || blocks.length !== 2 || prefix.match(/<table\b/gi)?.length !== 2 ||
          !first.includes(blocks[0]) || /<script\b/i.test(blocks[1])) break;
      return first + '\n' + blocks[1];
    }
    throw new Error('SII: missing or changed aggregate sections');
  } finally { await reader.cancel(); }
}
