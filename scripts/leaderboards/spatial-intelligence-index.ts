// Axis Spatial, Geospatial Intelligence Index v1.0. The publisher's /arena page now serves v2.
// October 19 is the snapshot date. The note does not give the date of each run.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text, tables } from '../lib/html.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const feed = 'https://www.axisspatial.com/blog/geospatial-ai-benchmark';
const board: Leaderboard = {
  benchmark: 'spatial-intelligence-index',
  url: feed + '#first-results',
  feed,
  terms: 'Axis Spatial permits reuse with attribution and a link, and its robots.txt allows this article. https://www.axisspatial.com/arena/methodology/data-policy',
  static: 'paper',
  harnesses: 'system',
  headline: 'Axis Spatial published these scores out of 100 on October 19, 2026, for entries that completed every group in their view.',
  async fetch() {
    const html = (await fetchText(feed)).replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    const titles = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi);
    const articles = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/gi);
    if (titles?.length !== 1 || text(titles[0]) !== 'Introducing the Geospatial Intelligence Index' || articles?.length !== 1)
      throw new Error('Missing or repeated Axis Spatial launch article');
    const page = articles[0];
    // Pin the release attribution, setup, labels, values and costs. Ignore changes to the site's navigation and news.
    const section = (pattern: RegExp) => {
      const hits = page.match(pattern);
      if (hits?.length !== 1) throw new Error('Missing or repeated Axis Spatial v1 release section');
      return hits[0].replace(/\s+/g, ' ');
    };
    const setup = section(/<p><strong>The same harnesses\.<\/strong>[\s\S]*?<\/p>/g);
    const first = section(/<h2 id="first-results">[\s\S]*?<\/table>/g);
    const open = section(/<h2 id="open-weights">[\s\S]*?<\/figure>/g);
    const release = section(/<p>Axis Spatial, <a [\s\S]*?Figures in this note are from Version 1.0[\s\S]*?<\/p>/g);
    const digest = createHash('sha256').update([setup, first, open, release].join('\n')).digest('hex');
    if (digest !== 'e143c0fddda00e2d5c924cae1656651c507b001cf2ff3c527474f521290efa67')
      throw new Error('Review the October 19 Axis Spatial v1 figures, harnesses and cost table');

    // The low-effort gpt-oss-120b entry is a Terminus-2 run. The publisher also lists a high-effort Codex run.
    const rows = new Map<string, LeaderboardRow>();
    function add(entry: string, value: string, view: string, anchor: string, isOpen = false) {
      const match = /^(.+) \(([^()]+)\)$/.exec(entry);
      if (!match) throw new Error('Missing reasoning level for ' + entry);
      const [, model, effort] = match;
      const harness = model.startsWith('Claude ') ? 'Claude Code' : model.startsWith('GPT-') ? 'Codex' : 'Terminus-2';
      const key = view + ' / ' + entry;
      const score = decimal(value, 100);
      const prior = rows.get(key);
      if (prior) {
        if (prior.score !== score) throw new Error('Conflicting v1 scores for ' + key);
        return prior;
      }
      const row: LeaderboardRow = {
        model: guardModelSnapshot(model), harness, score, setting: view + ' · ' + effort, link: feed + '#' + anchor,
        ...(isOpen ? { open: true } : {}),
      };
      rows.set(key, row);
      return row;
    }
    // Read printed labels, never bar widths. Opus 5.5 appears again as a reference in the open-weights figure.
    for (const [source, anchor] of [[first, 'first-results'], [open, 'open-weights']]) {
      const items = source.match(/<li>.*?<\/li>/g) ?? [];
      if (items.length !== (anchor === 'first-results' ? 10 : 11)) throw new Error('Incomplete text-only chart');
      for (const item of items) {
        const m = text(item).match(/^(.+?)(, for reference)? (\d+\.\d+)$/);
        if (!m) throw new Error('Invalid Axis Spatial chart value');
        add(m[1], m[3], 'Text only', anchor, anchor === 'open-weights' && !m[2]);
      }
    }
    // The cost table adds two other settings. A price never transfers to another level or to the vision view.
    const costs = resultRows(tables(first).map(t => t.map(r => r.map(c => c.text))), 'Entry|Text only index|Cost per agent task');
    for (const [name, value, price] of costs) {
      const [harness, entry] = name.split(' – ');
      const row = add(entry, value, 'Text only', 'first-results');
      if (row.harness !== harness || !price.startsWith('$')) throw new Error('Mismatched v1 cost row');
      row.cost = decimal(price.slice(1));
      row.preserveCostPrecision = true;
    }
    const vision = text(first).match(/In Text \+ vision, (.+?) leads at ([\d.]+), ahead of (.+?) at ([\d.]+) and (.+?) at (\d+\.\d+)\./);
    if (!vision) throw new Error('Missing text and vision comparisons');
    for (const i of [1, 3, 5]) add(vision[i], vision[i + 1], 'Text + vision', 'first-results');
    if (rows.size !== 25 || costs.length !== 3) throw new Error('Incomplete Axis Spatial v1 release');
    return [...rows.values()];
  },
};
export default board;
