import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/Simplified-Reasoning/ComBench';
const FEED = 'https://raw.githubusercontent.com/Simplified-Reasoning/ComBench/main/README.md';

export default {
  benchmark: 'combench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official ComBench repository README (arXiv:2606.10479).',
  headline: 'Overall average accuracy (%) across Analysis and Construction tasks from the official ComBench README leaderboard, with Overall Best@4 and per-track averages in stats/parts.',
  parts: {
    analysisAvg: 'Analysis Avg.',
    constructionAvg: 'Construction Avg.',
  },
  stats: {
    overallBest4: { name: 'Overall Best@4', unit: '%', better: 'higher' },
    analysisBest4: { name: 'Analysis Best@4', unit: '%', better: 'higher' },
    constructionBest4: { name: 'Construction Best@4', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Analysis Avg/i.test(cleanCell(g[0]?.[1] ?? '')) && /Overall Avg/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!t) throw new Error('combench: Leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const aa = firstNum(r[1]); if (aa !== undefined) metrics.analysisAvg = aa;
      const ab = firstNum(r[2]); if (ab !== undefined) metrics.analysisBest4 = ab;
      const ca = firstNum(r[3]); if (ca !== undefined) metrics.constructionAvg = ca;
      const cb = firstNum(r[4]); if (cb !== undefined) metrics.constructionBest4 = cb;
      const ob = firstNum(r[6]); if (ob !== undefined) metrics.overallBest4 = ob;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 8) throw new Error(`combench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
