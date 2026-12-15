// This study reports adjusted rates for systems and raw rates for individual briefs.
// Read only its two research pages. Never substitute a pooled raw rate for the headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://21st.dev/benchmarks/turing-ui';
const names = ['Ledger', 'Aurelia', 'Orbit', 'Nocturne'];
const parts: NonNullable<Leaderboard['parts']> = {};
const stats: NonNullable<Leaderboard['stats']> = { rating: { name: 'Head-to-head rating', unit: 'rating', better: 'higher' } };
for (const name of names) {
  const key = name.toLowerCase();
  parts[key] = { name, group: 'Brief', unit: '%', better: 'higher', note: 'Share of viewers who opened this design.' };
  stats[key + 'Opened'] = { name: name + ' · opens', unit: 'count' };
  stats[key + 'Seen'] = { name: name + ' · views', unit: 'count' };
}

export function parseTuringUI(page: string, paper: string): LeaderboardRow[] {
  const datasets = [...page.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map(m => JSON.parse(m[1])).filter(d => d?.['@type'] === 'Dataset' && d.url === url);
  const [data] = datasets;
  if (datasets.length !== 1 || data.temporalCoverage !== '2026-10-13/2026-11-02' ||
      !Array.isArray(data.hasPart) || data.hasPart.length !== 12) throw new Error('Turing UI study or cohort changed');
  const study = text(paper).replaceAll(' %', '%');
  if (!study.includes('Every rate carries a 95% Wilson score interval') ||
      !study.includes('adjusted for its mix of briefs')) throw new Error('Turing UI method changed');
  const byModel = new Map<string, LeaderboardRow>();
  for (const p of data.hasPart) {
    const found = /^(.+?): (\d+\.\d)% pick rate \(95% interval (\d+\.\d) to (\d+\.\d)%\), head-to-head rating (\d+), \$(\d+\.\d\d) for four heroes\.$/.exec(p.description);
    if (!found || p['@type'] !== 'Dataset' || p.name !== found[1] + ' on Turing UI Bench') throw new Error('Invalid Turing UI entry');
    const model = found[1];
    const [score, low, high, rating, cost] = found.slice(2).map(Number);
    if (byModel.has(model) || !(low <= score && score <= high && high <= 100 && rating > 0 && cost > 0) ||
        !Number.isFinite(cost + rating)) throw new Error('Invalid Turing UI result');
    byModel.set(model, { model, score, low, high, cost, metrics: { rating } });
  }
  let views = 0, opens = 0, start = 0;
  for (const [index, name] of names.entries()) {
    const end = study.indexOf('Figure ' + (index + 1) + '. The 12 outputs for ' + name + ',', start);
    if (end < start) throw new Error('Missing Turing UI figure for ' + name);
    const items = [...study.slice(start, end).matchAll(/#\s*(\d+) (.{2,48}?) (\d+\.\d)% (\d+) of (\d+) developers opened it/g)];
    if (items.length !== byModel.size) throw new Error('Incomplete Turing UI figure');
    start = end;
    const key = name.toLowerCase();
    for (const [i, item] of items.entries()) {
      const fields = byModel.get(item[2])?.metrics;
      const [rate, opened, seen] = item.slice(3).map(Number);
      if (!fields || fields[key] !== undefined || Number(item[1]) !== i + 1 || opened > seen ||
          seen < 1 || (100 * opened / seen).toFixed(1) !== item[3]) throw new Error('Turing UI per-brief data disagree');
      fields[key] = rate;
      fields[key + 'Opened'] = opened;
      fields[key + 'Seen'] = seen;
      views += seen;
      opens += opened;
    }
  }
  if (views !== 39787 || opens !== 904 || !text(page).includes('39,787 views, 904 opens')) throw new Error('Turing UI totals changed');
  return [...byModel.values()];
}

const board: Leaderboard = {
  benchmark: 'turing-ui', url, feed: url, costPer: 'run', static: 'paper',
  terms: '21st Labs publishes this fixed study in the results metadata and figures 1 to 4 of its method report.',
  headline: '21st adjusts each pick rate for the mix of briefs. Each cost covers all four designs. The leading systems have overlapping 95% Wilson intervals.',
  parts, stats,
  async fetch() {
    return parseTuringUI(await fetchText(url), await fetchText(url + '/method'));
  },
};
export default board;
