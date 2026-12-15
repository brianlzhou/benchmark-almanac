import type { Leaderboard } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { verifyRows } from '../lib/boards/lb-w4-hf-util.ts';

const url = 'https://taolusi.github.io/CSpider-explorer';
const board: Leaderboard = {
  benchmark: 'cspider', url, feed: url,
  terms: 'The CSpider authors publish the results on GitHub Pages, with no crawl restriction on this page.',
  headline: 'Test set exact match, ignoring literal values in the SQL queries.',
  parts: { dev: { name: 'Development set', group: 'Split' } },
  async fetch() {
    const html = await fetchText(url);
    const table = tables(html).find(([head]) => head?.map((cell) => cell.text).join('|') === 'Rank|Model|Dev|Test');
    if (!table || !html.includes('Exact Set Match without Values')) throw new Error('CSpider: leaderboard changed');
    const rows = table.slice(1).map(([rank, entry, dev, test]) => {
      const [name, org] = entry.html.split(/<p class="institution">/);
      const date = rank.html.match(/<span class="date [^"]+">([^<]+)<\/span>/)?.[1];
      if (!org || !date || ![test, dev].every((c) => c.text && +c.text >= 0 && +c.text <= 100)) {
        throw new Error('CSpider: invalid result for ' + entry.text);
      }
      return {
        model: text(name).replace(/\s*\(based on .+$/, ''),
        submitter: text(org.split('</p>')[0]),
        date: new Date(date + ' UTC').toISOString().slice(0, 10),
        link: org.match(/<a class="link" href="\s*(https?:\/\/[^"]+)"/)?.[1],
        score: Number(test.text),
        metrics: { dev: Number(dev.text) },
      };
    });
    return verifyRows(rows, 14, 'CSpider');
  },
};
export default board;
