// Frontier-Eng (Einsia AI and Navers Lab, arXiv:2604.12290): 47 executable real-world engineering optimization tasks.
// Reads the live medal_leaderboard.csv from the official Frontier-Engineering repository. Headline score is Medal_v1
// (0 to 1 average medal credit across all 47 tasks against frozen top-3 peer baselines).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const URL = 'https://lab.einsia.ai/frontier-eng/';
const FEED = 'https://raw.githubusercontent.com/Einsia/Frontier-Engineering/main/leaderboard/medal_leaderboard.csv';

const board: Leaderboard = {
  benchmark: 'frontier-eng',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard CSV published by Einsia AI in the Frontier-Engineering GitHub repository.',
  parts: {
    medalLite: { name: 'Frontier-Eng Lite', unit: 'score', better: 'higher' },
  },
  stats: {
    gold: { name: 'Gold medals', unit: 'count', better: 'higher' },
    silver: { name: 'Silver medals', unit: 'count', better: 'higher' },
    bronze: { name: 'Bronze medals', unit: 'count', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const recs = parseCsv(csv);
    const rows: LeaderboardRow[] = [];
    for (const r of recs) {
      const model = r.Model?.trim();
      const score = Number(r.Medal_v1);
      if (!model || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      const lite = Number(r.Medal_v1lite);
      if (Number.isFinite(lite)) metrics.medalLite = lite;
      const gold = Number(r.Gold);
      const silver = Number(r.Silver);
      const bronze = Number(r.Bronze);
      if (Number.isFinite(gold)) metrics.gold = gold;
      if (Number.isFinite(silver)) metrics.silver = silver;
      if (Number.isFinite(bronze)) metrics.bronze = bronze;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 5) throw new Error(`Expected at least 5 Frontier-Eng rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
