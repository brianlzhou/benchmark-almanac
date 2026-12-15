// Next.js publishes the complete table, including rows behind the page's
// "show more" control, at /evals.md. This suite uses private full applications.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const feed = 'https://nextjs.org/evals.md';
const header = 'Model|Harness|Pass rate (pass@1)|Tokens (mean)|Cost (mean)|Time (mean)';

function triple(cell: string, pattern: RegExp, scale: number) {
  const match = cell.match(pattern);
  if (!match) throw new Error('Missing Next.js value or confidence interval');
  const [center, low, high] = match.slice(1).map(s => Number(s) * scale);
  if (![low, center, high].every(Number.isFinite) || low > center || center > high)
    throw new Error('Invalid Next.js confidence interval');
  return [center, low, high];
}

export function fullAppRows(source: string): LeaderboardRow[] {
  const heads = [...source.matchAll(/^## Models on (Next\.js [\w.-]+)\s*$/gm)];
  const modelTables = markdownTables(source).filter(t => t[0]?.join('|') === header);
  if (heads.length !== 1 || modelTables.length !== 1 || !source.includes('95% Wilson confidence intervals') ||
    !source.includes('Tokens include cached input')) throw new Error('Next.js full-app method or columns changed');
  const table = modelTables[0];
  const total = table.at(-1)?.[0].match(/^All (\d+) models$/);
  if (!total || Number(total[1]) !== table.length - 2 || table.length < 15)
    throw new Error('Incomplete Next.js full-app comparison');
  const seen = new Set<string>();
  return table.slice(1, -1).map(cells => {
    const [model, harness, pass, usage, price, elapsed] = cells;
    const id = JSON.stringify([model, harness]);
    if (cells.length !== 6 || !model || !harness || harness === '—' || /^All \d+ models$/.test(model) || seen.has(id))
      throw new Error('Invalid Next.js model or harness');
    seen.add(id);
    const [score, low, high] = triple(pass, /^(\d+)% \((\d+)%[–-](\d+)%\)$/, 1);
    if (high > 100) throw new Error('Invalid Next.js pass rate');
    const [totalTokens, tokensLow, tokensHigh] = triple(usage, /^(\d+(?:\.\d+)?)M \((\d+(?:\.\d+)?)M[–-](\d+(?:\.\d+)?)M\)$/, 1e6);
    const [cost, costLow, costHigh] = triple(price, /^\$(\d+(?:\.\d+)?) \(\$(\d+(?:\.\d+)?)[–-]\$(\d+(?:\.\d+)?)\)$/, 1);
    const [latency, secondsLow, secondsHigh] = triple(elapsed, /^(\d+(?:\.\d+)?) min \((\d+(?:\.\d+)?) min[–-](\d+(?:\.\d+)?) min\)$/, 60);
    if (totalTokens <= 0 || latency <= 0) throw new Error('Invalid Next.js trial usage');
    return { model, harness, score, low, high, cost, setting: heads[0][1],
      metrics: { totalTokens, tokensLow, tokensHigh, costLow, costHigh, latency, secondsLow, secondsHigh } };
  });
}

const board: Leaderboard = {
  benchmark: 'nextjs-full-app-evals',
  url: 'https://nextjs.org/evals', feed, harnesses: 'system',
  terms: 'Vercel publishes the aggregate figures and their definitions at https://nextjs.org/evals.md. The full-application tasks are private.',
  headline: 'First-attempt pass rate with 95% Wilson intervals. Usage, cost and time average all trials. Tokens include cached input. Time excludes setup and grading.',
  chart: {
    title: 'Pass rate vs. cost',
    x: { key: 'cost', label: 'Mean cost per trial', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Pass rate', unit: '%', better: 'higher' },
    note: 'Vercel uses public list prices for successful and failed trials.',
  },
  stats: {
    totalTokens: { name: 'Mean tokens per trial', unit: 'tokens' },
    latency: { name: 'Mean trial time', unit: 'seconds', better: 'lower' },
  },
  async fetch() { return fullAppRows(await fetchText(feed)); },
};
export default board;
