// Edition c6 combines two ladders. Archived c5 used one ladder and has
// separate results. A minus-one sort value denotes an absent measurement.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://rotomarena.org/benchmarks/rotom-champ-bench/';
const columns = '#|Model|Main (95% CI) 1|Mirror Elo|Own-Team Elo|Games (Own/Mirror)|Fallback 2|Tokens / turn|Cost / game';

export function rotomRows(html: string): LeaderboardRow[] {
  const raw = [...html.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi)].map(m => m[0]);
  const header = (t: string) => tables(t)[0]?.[0]?.map(c => c.text).join('|');
  const ratings = raw.filter(t => header(t) === columns);
  if (ratings.length !== 1 || !raw.some(t => header(t)?.startsWith('Version|Format|Teams|') &&
      tables(t)[0][1]?.[0].text === 'c6') || !text(html).includes('Main is the mean of the two'))
    throw new Error('Rotom rating version changed');
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const [, attr, body] of ratings[0].matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
    if (!/<td\b/i.test(body) || /\bdata-ranked="0"/.test(attr)) continue;
    const cells = tables('<table><tr>' + body + '</tr></table>')[0][0];
    const values = cells.map(c => c.attrs['data-value']);
    if (!attr.includes('data-ranked="1"') || !/\bdata-open="[01]"/.test(attr) || cells.length !== 9 ||
      values.some((v, i) => !v || (i !== 1 && !/^-?\d+(?:\.\d+)?$/.test(v)))) throw new Error('Invalid Rotom row');
    const model = values[1];
    const [, , score, mirror, own, trials, fallback, tokens, cost] = values.map(Number);
    const games = cells[5].text.match(/^(\d+)\/(\d+)$/);
    const link = cells[1].html.match(/href="(\/models\/[\w.-]+\/)"/)?.[1];
    if (!link || !games || seen.has(model) || Number(games[1]) + Number(games[2]) !== trials ||
      Math.abs(score - (mirror + own) / 2) > 0.101 || Math.min(score, mirror, own) <= 0 ||
      !Number.isInteger(tokens) || (tokens < 0 && !(tokens === -1 && cells[7].text === '—')) ||
      (cost === 0 && cells[8].text !== 'free') || (cost < 0 && !(cost === -1 && cells[8].text === '—')) ||
      (fallback < 0 && !(fallback === -1 && cells[6].text === '—')) || fallback > 1)
      throw new Error('Inconsistent Rotom run for ' + model);
    seen.add(model);
    const metrics: Record<string, number> = {
      own, mirror, ownGames: Number(games[1]), mirrorGames: Number(games[2]),
    };
    if (fallback !== -1) metrics.fallback = fallback * 100;
    if (cost !== -1) metrics.pricePerGame = cost;
    if (tokens !== -1) metrics.tokensPerTurn = tokens;
    const bounds = [score, mirror, own].map((rating, i) => {
      const cell = cells[2 + i].html;
      if (rating === 1500 && model === 'GPT-OSS 20B' && cell.includes('Fixed by definition')) return;
      const m = cell.match(/95% interval (\d+)[–-](\d+)/);
      if (!m || Number(m[1]) > rating || Number(m[2]) < rating) throw new Error('Invalid Rotom interval');
      return [Number(m[1]), Number(m[2])];
    });
    if (bounds[1]) [metrics.mirrorLow, metrics.mirrorHigh] = bounds[1];
    if (bounds[2]) [metrics.ownLow, metrics.ownHigh] = bounds[2];
    rows.push({ model, score, trials, open: attr.includes('data-open="1"'), cost: cost === -1 ? undefined : cost, setting: 'c6',
      link: new URL(link, feed).href, low: bounds[0]?.[0], high: bounds[0]?.[1], metrics });
  }
  if (rows.length < 28 || !seen.has('GPT-OSS 20B')) throw new Error('Missing ranked Rotom results');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'rotom-champ-bench', url: feed, feed,
  terms: 'RotomArena dedicates ratings and match data to CC0. https://rotomarena.org/credits/',
  headline: 'The c6 rating averages Mirror Elo and Own-Team Elo. GPT-OSS 20B anchors both at 1500. Provisional entries are excluded.',
  parts: {
    mirror: { name: 'Mirror Elo', unit: 'elo', better: 'higher' },
    own: { name: 'Own-Team Elo', unit: 'elo', better: 'higher' },
  },
  stats: {
    ownGames: { name: 'Own-team games', unit: 'count' },
    mirrorGames: { name: 'Mirror games', unit: 'count' },
    fallback: { name: 'Fallback rate', unit: '%', better: 'lower' },
    tokensPerTurn: { name: 'Tokens per turn', unit: 'tokens' },
    pricePerGame: { name: 'Cost per game, including free runs', unit: 'usd', better: 'lower' },
  },
  chart: {
    title: 'Rating against cost per game',
    note: 'The main rating averages the two ladders. The logarithmic axis shows runs with positive costs.',
    x: { key: 'cost', label: 'Cost per game', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Rating', unit: 'elo', better: 'higher' },
  },
  async fetch() { return rotomRows(await fetchText(feed)); },
};
export default board;
