// FrontierEE Bench: Evident Machines' results table, read from the benchmark page. Each model's row gives its
// reasoning effort, Pass@1 and cost per trial. The cost chart's point titles add the passed count and the 95% credible
// interval ("Claude Fable 5.2: $4.44 per run, 11/30 passed (37%, 95% interval 28–53%)").
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const URL = 'https://evidentmachines.com/frontier-ee-bench/';
const board: Leaderboard = {
  benchmark: 'frontier-ee-bench',
  url: URL,
  feed: `${URL} (the results table and the cost chart's point titles in the page HTML)`,
  terms: 'Evident Machines’ terms (November 2026) allow automated collection as its robots.txt permits, and robots.txt allows this page. Results are credited to Evident Machines.',
  stats: { passed: { name: 'Runs passed', unit: 'count', better: 'higher' }, runs: { name: 'Runs', unit: 'count' } },
  chart: {
    title: 'Performance vs. cost',
    note: 'Cost per run in US dollars on a log scale against Pass@1 on all 10 tasks.',
    x: { key: 'cost', label: 'Cost per run', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Pass@1', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = (await fetchText(URL)).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    // CSS modules change their prefix and delimiter. Match the visible column headings instead.
    const results = tables(html.replace(/<tfoot\b[^>]*>[\s\S]*?<\/tfoot>/gi, '')).filter(([head]) => head?.length === 3 && head[0].text === 'Model' &&
      head[1].text === 'Pass@1' && head[2].text.startsWith('Cost per trial ($)'));
    if (results.length !== 1 || !results[0][0][2].text.includes('over all 10 tasks'))
      throw new Error('FrontierEE Bench: review table or trial scope');
    const dates = [...html.matchAll(/As of (\d{1,2}) ([A-Za-z]+) (\d{4})\b/g)];
    if (!dates.length || dates.some(m => m[0] !== dates[0][0]))
      throw new Error('FrontierEE Bench: missing or conflicting date');
    const asOf = dates[0];
    const day = new Date(`${asOf[2]} ${asOf[1]}, ${asOf[3]} UTC`);
    if (!Number.isFinite(day.getTime()) || day.getUTCDate() !== Number(asOf[1]) ||
        day.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }) !== asOf[2])
      throw new Error('FrontierEE Bench: invalid date');
    const date = day.toISOString().slice(0, 10);

    const detail = new Map<string, { cost: number; passed: number; runs: number; rounded: number; low: number; high: number }>();
    for (const [, title] of html.matchAll(/<title\b[^>]*>([^<]*)<\/title>/gi)) {
      const m = text(title).match(/^(.+?): \$(\d+(?:\.\d+)?) per run, (\d+)\/(\d+) passed \((\d+)%, 95% interval (\d+)[–-](\d+)%\)(?:, on the Pareto frontier)?$/);
      if (!m) continue;
      if (detail.has(m[1])) throw new Error('FrontierEE Bench: duplicate chart point');
      const [cost, passed, runs, rounded, low, high] = m.slice(2).map(Number);
      detail.set(m[1], { cost, passed, runs, rounded, low, high });
    }
    const rows: LeaderboardRow[] = results[0].slice(1).map(cells => {
      // The middle cell contains the score bar. The first cell includes the effort after the model.
      const model = cells[0]?.text.match(/^(.+) (high)$/);
      const pct = cells[1]?.text.match(/^(\d+(?:\.\d+)?)%$/);
      const price = cells[3]?.text.match(/^\$(\d+(?:\.\d+)?)$/);
      if (cells.length !== 4 || !model || !pct || !price)
        throw new Error('FrontierEE Bench: missing model, effort, pass rate or cost');
      const [, name, setting] = model;
      const score = Number(pct[1]), cost = Number(price[1]);
      const d = detail.get(name);
      if (!d || d.runs !== 30 || d.passed > d.runs || d.rounded !== Math.round(100 * d.passed / d.runs) ||
          score !== Math.round(1000 * d.passed / d.runs) / 10 || !Number.isFinite(cost) || cost <= 0 || cost !== d.cost ||
          d.low >= d.high || d.high > 100 || d.low > score || d.high < score)
        throw new Error('FrontierEE Bench: table and chart disagree for ' + name);
      detail.delete(name);
      return { model: name, setting, score, date, cost, trials: 3, low: d.low, high: d.high,
        metrics: { passed: d.passed, runs: d.runs } };
    });
    if (rows.length < 5 || detail.size) throw new Error('FrontierEE Bench: incomplete results');
    return rows;
  },
};
export default board;
