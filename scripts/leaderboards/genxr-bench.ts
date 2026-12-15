import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.29014';

export default {
  benchmark: 'genxr-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GenXR-Bench (arXiv:${ARXIV}) HTML Table 3.`,
  headline: 'GenXR-Bench overall Pass@1 extended-reality coding task success rate (%) across 112 tasks from Table 3.',
  parts: {
    repair: 'Repair',
    feature: 'Feature',
    app: 'App',
  },
  stats: {
    turns: { name: 'Mean interaction turns per task', unit: 'count' },
    taskTokensM: { name: 'Mean tokens per task (millions)', unit: 'millions', note: 'Table 3 reports token usage without a separate output count.' },
    designScore: { name: 'Design quality score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /Pass@1/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('genxr-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      const ov = firstNum(r[1]);
      if (ov === undefined) continue;
      const metrics: Record<string, number> = {};
      const rep = firstNum(r[2]); if (rep !== undefined) metrics.repair = round(rep, 1);
      const fea = firstNum(r[3]); if (fea !== undefined) metrics.feature = round(fea, 1);
      const app = firstNum(r[4]); if (app !== undefined) metrics.app = round(app, 1);
      const ds = firstNum(r[5]); if (ds !== undefined) metrics.designScore = round(ds, 2);
      if (t.rows[1][7] !== 'Turns' || t.rows[1][8] !== 'Tokens (M)') throw new Error('genxr-bench: efficiency columns changed');
      const turns = firstNum(r[7]);
      const tokens = firstNum(r[8]);
      if (turns !== undefined) metrics.turns = turns;
      if (tokens !== undefined) metrics.taskTokensM = tokens;
      const cost = firstNum(r[9]);
      rows.push({
        model: guardSnapshot(name),
        score: round(ov, 1),
        ...(cost !== undefined ? { cost: round(cost, 2) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`genxr-bench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
