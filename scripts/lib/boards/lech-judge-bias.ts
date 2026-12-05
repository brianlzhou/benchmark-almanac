// Each score is the absolute distance from the published neutral value, in percentage points.
// Keep the signed source value as a statistic. Never rank a negative bias as better than zero.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { mdTables, ghRaw } from '../../leaderboards/big-bench-extra-hard.ts';
import { LECH_MAZUR_ALIASES, lechMazurName } from '../../leaderboards/nyt-connections-extended.ts';

export function biasRows(md: string, column: string, neutral: number): LeaderboardRow[] {
  const table = mdTables(md).find(t => ['Model', 'Judge'].includes(t.head[0]) && t.head.includes(column));
  if (!table) throw new Error(`Missing bias table column: ${column}`);
  const index = table.head.indexOf(column);
  const rows = table.rows.map(c => {
    const match = c[index]?.match(/^([+-]?\d+(?:\.\d+)?)/);
    if (!c[0] || !match) throw new Error('Invalid bias result');
    const signed = Number(match[1]) - neutral;
    const name = c[0].replace(/\s*\((high|thinking)\)$/, '');
    const setting = c[0].match(/\((high|thinking)\)$/)?.[1];
    return { ...lechMazurName(name), ...(setting ? { setting } : {}), score: Math.abs(signed), metrics: { signedChange: signed } };
  });
  if (!rows.length) throw new Error('Empty bias table');
  return rows;
}

export function judgeBiasBoard(benchmark: string, repo: string, column: string, neutral = 0): Leaderboard {
  const feed = ghRaw(`lechmazur/${repo}`, 'README.md');
  return {
    benchmark, url: `https://github.com/lechmazur/${repo}`, feed,
    terms: 'Public results attributed to Lech Mazur. Source repository terms apply.',
    headline: 'Absolute deviation from neutrality (percentage points)',
    aliases: { ...LECH_MAZUR_ALIASES, 'Xiaomi MiMo V2.6 Pro': 'mimo-v2-6-pro' },
    stats: { signedChange: { name: 'Signed deviation from neutrality (percentage points)', unit: 'score' } },
    async fetch() { return biasRows(await fetchText(feed), column, neutral); },
  };
}
