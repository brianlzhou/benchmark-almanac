import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://gracia.ai/ego2twin';
const feed = url + '/methodology';
const board: Leaderboard = {
  benchmark: 'ego2twin-simple', url, feed,
  terms: 'Gracia allows this path in robots.txt and publishes the tables without a login. The tables state no separate data license.',
  headline: 'Gracia averages scene scores within each repeat, then averages three repeats. Each input mode covers all eight scenes.',
  reference: ['No harness'], harnesses: 'system',
  chart: {
    title: 'What a score costs',
    x: { key: 'cost', label: 'Cost per scene', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Score', unit: 'score', better: 'higher' },
    note: 'Gracia uses list prices and estimates costs from token counts when a command-line tool omits them.',
  },
  async fetch() {
    const html = await fetchText(url);
    const method = await fetchText(feed);
    const [costs, ...extra] = tables(method).filter(t => t[0]?.map(c => c.text).join('|') === 'Agent|Harness|Input|USD per scene|Score');
    if (!costs || extra.length || !text(method).includes('Every row is run 3 times')) throw new Error('Changed Gracia protocol');
    // The leaderboard has one monocular-only run. Keep it even though the paired comparison omits it.
    const prices = new Map<string, number>();
    for (const cells of costs.slice(1)) {
      const [agent, harness, input, price, score] = cells.map(c => c.text);
      const key = [agent, harness, input, score].join('|');
      if (cells.length !== 5 || prices.has(key) || !/^\$\d+(?:\.\d+)?$/.test(price)) throw new Error('Invalid Gracia cost');
      prices.set(key, Number(price.slice(1)));
    }
    const rows: LeaderboardRow[] = [];
    const modes = new Set<string>();
    for (const table of html.matchAll(/<table\b[\s\S]*?<\/table>/gi)) {
      const caption = text(table[0].match(/<caption[^>]*>([\s\S]*?)<\/caption>/i)?.[1] ?? '');
      const match = caption.match(/^Leaderboard, (stereo|monocular) input \(.+\)\. Score out of 100, scorer version 13, results of (\d{4}-\d{2}-\d{2})\.$/);
      if (!match || modes.has(match[1]) || !text(method).includes('Scorer version 13 · updated ' + match[2])) throw new Error('Changed Gracia scorer');
      modes.add(match[1]);
      const input = match[1] === 'stereo' ? 'Stereo' : 'Monocular';
      const [header, ...runs] = tables(table[0])[0];
      if (header.map(c => c.text).join('|') !== 'Agent|Harness|Score' || runs.length < (input === 'Stereo' ? 13 : 14)) throw new Error('Incomplete Gracia table');
      const seen = new Set<string>();
      for (const cells of runs) {
        const [agent, harness, raw] = cells.map(c => c.text);
        const name = /^(.+), (low|medium|high|xhigh|max)$/.exec(agent);
        const id = [agent, harness].join('|');
        const key = [agent, harness, input, raw].join('|');
        const cost = prices.get(key);
        if (!name || cells.length !== 3 || !['Perceptual Harness', 'No harness'].includes(harness) ||
            !/^\d+(?:\.\d+)?$/.test(raw) || Number(raw) > 100 || !Number.isFinite(cost) || seen.has(id))
          throw new Error('Missing, duplicate or inconsistent Gracia result');
        prices.delete(key);
        seen.add(id);
        rows.push({ model: name[1], setting: input + ', ' + name[2], harness, score: Number(raw), cost, trials: 3 });
      }
    }
    if (modes.size !== 2 || prices.size || new Set(rows.map(r => r.model)).size < 7) throw new Error('Incomplete Gracia coverage');
    return rows;
  },
};
export default board;
