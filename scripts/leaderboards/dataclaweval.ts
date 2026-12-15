import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/Dicemy/DataClawEval';
const FEED = 'https://raw.githubusercontent.com/Dicemy/DataClawEval/master/README.md';

export default {
  benchmark: 'dataclaweval',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official DataClawEval repository README (arXiv:2607.28033).',
  headline: 'Overall data-analysis agent score (0 to 100 scale, %) across 100 bilingual English and Chinese tasks from the official DataClawEval README, with average tokens per task in stats.',
  stats: {
    avgTokensK: { name: 'Average tokens per task', unit: 'thousands', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 12 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Overall score/i.test(cleanCell(g[0]?.[1] ?? '')),
    );
    if (!t) throw new Error('dataclaweval: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const tokStr = cleanCell(r[2] ?? '');
      const tok = firstNum(tokStr);
      if (tok !== undefined) metrics.avgTokensK = /m$/i.test(tokStr) ? Math.round(tok * 10000) / 10 : tok;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    if (rows.length < 12) throw new Error(`dataclaweval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
