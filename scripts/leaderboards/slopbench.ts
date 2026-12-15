import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'slopbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.33905',
  feed: 'https://arxiv.org/html/2609.33905',
  terms: 'Tables 1 and 3 from the SlopBench paper (arXiv:2609.33905, CC BY 4.0).',
  headline: 'Overall Slop Index across email, essay, chat, and social writing domains (lower is better).',
  parts: {
    email: { name: 'Email', better: 'lower' },
    essay: { name: 'Essay', better: 'lower' },
    chat: { name: 'Chat', better: 'lower' },
    social: { name: 'Social', better: 'lower' },
  },
  stats: {
    rank: { name: 'Rank by slop', unit: 'count', note: 'The paper ranks the highest Slop Index first. The 95% bootstrap rank is a single point for Mistral Large and a range for every other model.' },
    maxSamplesPerScenario: { name: 'Sample limit per scenario', unit: 'count', note: 'Table 1 gives a maximum per model and scenario. Actual output counts vary.' },
    length: { name: 'Length Axis', unit: '%', better: 'lower' },
    opener: { name: 'Opener Axis', unit: '%', better: 'lower' },
    rhythm: { name: 'Rhythm Axis', unit: '%', better: 'lower' },
    tells: { name: 'Tells Axis', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.33905');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Full scorecard/i.test(t.caption));
    if (!tbl) throw new Error('SlopBench Table 3 not found');
    const design = tables.find((t) => /Table 1: SlopBench at a glance/.test(t.caption));
    const cap = design?.rows.find((r) => r[0] === 'Samples per model and scenario')?.[1]?.match(/^up to (\d+)$/);
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const overall = firstNum(r[3]);
      if (overall === undefined) continue;
      const rank = r[1]?.match(/^(\d+)$/);
      const interval = r[2]?.match(/^(\d+)(?:-(\d+))?$/);
      if (!rank || !interval || tbl.rows[0]?.[2] !== '95% rank') throw new Error('SlopBench: rank format changed');
      // Table 3 explicitly calls the single value for Mistral Large a point.
      const rankInfo: Record<string, number> = interval[2] ? { rankLow: Number(interval[1]), rankHigh: Number(interval[2]) }
        : { rankIntervalPoint: Number(interval[1]) };
      const email = firstNum(r[4]);
      const essay = firstNum(r[5]);
      const chat = firstNum(r[6]);
      const social = firstNum(r[7]);
      const length = firstNum(r[8]);
      const opener = firstNum(r[9]);
      const rhythm = firstNum(r[10]);
      const tells = firstNum(r[11]);
      rows.push({
        model: guardSnapshot(name),
        score: overall,
        metrics: {
          rank: Number(rank[1]),
          ...rankInfo,
          ...(cap ? { maxSamplesPerScenario: Number(cap[1]) } : {}),
          ...(email !== undefined ? { email } : {}),
          ...(essay !== undefined ? { essay } : {}),
          ...(chat !== undefined ? { chat } : {}),
          ...(social !== undefined ? { social } : {}),
          ...(length !== undefined ? { length } : {}),
          ...(opener !== undefined ? { opener } : {}),
          ...(rhythm !== undefined ? { rhythm } : {}),
          ...(tells !== undefined ? { tells } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
