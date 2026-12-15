import { tables } from '../html.ts';
import { fetchText } from '../util.ts';

export const feed = 'https://physicalreality.com/research/simgen-bench/';
export const terms = 'Physical Reality allows search and AI input for this article in robots.txt. The tables state no separate data license.';
export const efforts = ['medium', 'high', 'xhigh', 'max'];
export const models = ['GPT-6.3 Astra', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'Claude Fable 5.2', 'Claude Opus 5.5'];

export async function simgen(suite: 'repair' | 'verification') {
  const html = await fetchText(feed);
  const conditions = suite === 'repair'
    ? ['All 20/20 settings across 13 episodes (47 turns, 480 s cap)', 'Turn 95% CIs use episode-cluster bootstrap']
    : ['Unified Verification Leaderboard (N = 146, 900 s strict cap)', 'All 5 models run at standard (medium) effort'];
  if (!html.includes('Introducing SimGen Bench 1.0') || !conditions.every(value => html.includes(value))) throw new Error('Unknown SimGen version');
  const source = tables(html).map(t => t.map(row => row.map(cell => cell.text)));
  return (header: string, size: number, matrix = false) => {
    const [t, ...duplicates] = source.filter(rows => rows[0].join('|') === header);
    if (duplicates.length || !t || t.length !== size + 1 || t.slice(1).some(row => row.length !== (matrix ? 21 : t[0].length)))
      throw new Error('Changed SimGen table: ' + header);
    return t.slice(1);
  };
}

export function bounded(cell: string, max: number, integer = false) {
  const num = Number(cell);
  if (!/^\d+(?:\.\d+)?$/.test(cell) || num > max || (integer && !Number.isSafeInteger(num)))
    throw new Error('Bad SimGen value: ' + cell);
  return num;
}

export function count(cell: string, total: number) {
  const [n, denominator, ...rest] = cell.split('/');
  if (rest.length || denominator !== String(total)) throw new Error('Bad SimGen denominator');
  return bounded(n, total, true);
}

export function pct(cell: string) {
  if (!cell.endsWith('%')) throw new Error('Missing SimGen percent');
  return bounded(cell.slice(0, -1), 100);
}

export function rate(cell: string, total: number) {
  const [value, tally, ...rest] = cell.split(' ');
  const score = pct(value), passed = count(tally, total);
  if (rest.length || Math.abs(score - 100 * passed / total) > 0.05001) throw new Error('SimGen count disagrees with rate');
  return { score, passed };
}

export function interval(cell: string, score: number) {
  const [left, right, ...rest] = cell.split('–');
  const low = bounded(left, 100), high = pct(right);
  if (rest.length || low > score || high < score) throw new Error('Bad SimGen interval');
  return { low, high };
}
