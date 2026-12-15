import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.27922';

function mapModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemma-4-31B$/i.test(s)) return 'Gemma 4 31B';
  return s;
}

const board: Leaderboard = {
  benchmark: 'harness-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 7 general-task mean oracle score (%) across 274 workflow tasks for all 70 model-harness configurations (10 models paired with 7 agent harnesses), joined with Table 8 multimodal mean scores (26 tasks) where evaluated.',
  harnesses: 'system',
  costPer: 'task',
  stats: {
    r08: { name: 'R0.8 Attainment', unit: '%', better: 'higher' },
    r1: { name: 'Full-Credit Rate (R1)', unit: '%', better: 'higher' },
    tokensK: { name: 'Mean Tokens (K)', unit: 'thousands', better: 'lower' },
    requests: { name: 'Mean Requests', unit: 'count', better: 'lower' },
    cost: { name: 'Mean API Cost', unit: 'usd', better: 'lower' },
    multimodalScore: { name: 'Multimodal Score (26 Tasks)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t7 = tables.find((t) => /^Table\s*7\b/i.test(t.caption.trim()));
    if (!t7) throw new Error('harness-bench: Table 7 not found');
    const t8 = tables.find((t) => /^Table\s*8\b/i.test(t.caption.trim()));

    const mmByKey = new Map<string, number>();
    if (t8) {
      let curM = '';
      for (const r of t8.rows.slice(1)) {
        const mCell = (r[0] ?? '').trim();
        if (mCell) curM = mCell;
        const hCell = (r[1] ?? '').trim();
        const sc = firstNum(r[2]);
        if (curM && hCell && sc !== undefined) {
          mmByKey.set(`${curM.toLowerCase()}||${hCell.toLowerCase()}`, sc);
        }
      }
    }

    const out: LeaderboardRow[] = [];
    let currentModel = '';
    for (const r of t7.rows.slice(1)) {
      const mCell = (r[0] ?? '').trim();
      if (mCell) currentModel = mCell;
      const harness = (r[1] ?? '').trim();
      const score = firstNum(r[2]);
      if (!currentModel || !harness || score === undefined) continue;

      const model = mapModel(currentModel);
      const metrics: Record<string, number> = {};
      const r08 = firstNum(r[3]);
      const r1 = firstNum(r[4]);
      const tokensK = firstNum(r[6]);
      const requests = firstNum(r[7]);
      const cost = firstNum(r[8]);
      const mm = mmByKey.get(`${currentModel.toLowerCase()}||${harness.toLowerCase()}`);
      if (r08 !== undefined) metrics.r08 = r08;
      if (r1 !== undefined) metrics.r1 = r1;
      if (tokensK !== undefined) metrics.tokensK = tokensK;
      if (requests !== undefined) metrics.requests = requests;
      if (cost !== undefined) metrics.cost = cost;
      if (mm !== undefined) metrics.multimodalScore = mm;

      out.push({
        model,
        harness,
        score,
        ...(cost !== undefined ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
