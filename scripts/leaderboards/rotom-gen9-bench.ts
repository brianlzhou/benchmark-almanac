// RotomArena reports Bradley-Terry ratings on an anchored Elo scale for Generation 9 singles (archived under
// /leaderboard/gen9ou-own-teams/). The HTML standings distinguish ranked entrants from an unranked baseline.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const feed = "https://rotomarena.org/leaderboard/gen9ou-own-teams/";
const board: Leaderboard = {
  benchmark: 'rotom-gen9-bench',
  url: feed,
  feed,
  terms: "The robots file publishes content signals. RotomArena dedicates its ratings and match data to CC0. Smogon teams and Pokémon assets have separate rights. https://rotomarena.org/credits/",
  stats: {
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    fallbackRate: { name: 'Fallback rate', unit: '%', better: 'lower' },
    tokensPerTurn: { name: 'Tokens per turn', unit: 'tokens' },
  },
  chart: {
    title: 'Rating against cost per game',
    note: 'Anchored Elo rating against cost per game, matching Figure 2 and its Pareto frontier on the Rotom Gen 9 Bench leaderboard.',
    x: { key: 'cost', label: 'Cost per game', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Rating', unit: 'elo', better: 'higher' },
  },
  async fetch() {
    const page = await fetchText(feed);
    const source = page.match(/<table\b[^>]*>[\s\S]*?Tokens \/ turn[\s\S]*?<\/table>/)?.[0];
    if (!source || !source.includes('Rating (95% CI)')) throw new Error('Missing Gen9 ratings');
    const rows = [];
    for (const m of source.matchAll(/<tr\b([^>]*data-ranked="1"[^>]*)>([\s\S]*?)<\/tr>/g)) {
      const c = tables('<table><tr>' + m[2] + '</tr></table>')[0][0];
      const model = c[1].attrs['data-value'], score = num(c[2].attrs['data-value']), ci = c[2].html.match(/95% interval (\d+)–(\d+)/);
      const values = c.slice(3,9).map(v => num(v.text));
      if (!model || score == null || values.slice(0, 5).some(v => v == null)) throw new Error('Incomplete Gen9 entry');
      const href = c[1].html.match(/href="([^"]+)"/)?.[1];
      const metrics: Record<string, number> = { wins: values[1]!, losses: values[2]!, winRate: values[3]!, fallbackRate: values[4]! };
      if (values[5] != null) metrics.tokensPerTurn = values[5];
      rows.push({ model, score, low: ci ? Number(ci[1]) : undefined, high: ci ? Number(ci[2]) : undefined, trials: values[0]!,
        open: m[1].includes('data-open="1"'), cost: c[9].text === 'free' ? 0 : num(c[9].text), link: href ? new URL(href, feed).href : undefined,
        metrics });
    }
    if (rows.length < 13) throw new Error('Missing ranked Gen9 entrants');
    return rows;
  },
};
export default board;
