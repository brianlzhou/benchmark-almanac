import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2607.27155';

const MODEL_MAP: Record<string, string> = {
  'Minimax M3': 'MiniMax M3',
};

const leaderboard: Leaderboard = {
  benchmark: 'omegause-officeval',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall rubric-verified deliverable score (%) across 100 long-horizon office-suite tasks (Table 3)',
  terms: `Scores parsed from Table 3 of the OmegaUse-OfficeVal paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    timeWeighted: { name: 'Time-Weighted', note: 'Human-labor time-weighted score', unit: 'score', better: 'higher' },
    priceWeighted: { name: 'Price-Weighted', note: 'Economic price-weighted score', unit: 'score', better: 'higher' },
    costPerTask: { name: 'Cost/Task', note: 'Mean inference cost per task (USD)', unit: 'usd', better: 'lower' },
    timeHours: { name: 'Time/Task', note: 'Mean execution time per task (hours)', unit: 'hours', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+3\b/i.test(tbl.caption) && tbl.rows.some((r) => /Time-Weighted/i.test(r.join(' '))));
    if (!t) throw new Error('omegause-officeval: Table 3 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 6) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|human)$/i.test(raw)) continue;
      const score = firstNum(r[1] ?? '');
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const tw = firstNum(r[2] ?? '');
      const pw = firstNum(r[3] ?? '');
      const cost = firstNum(r[4] ?? '');
      const hrs = firstNum(r[5] ?? '');
      if (tw !== undefined) metrics.timeWeighted = round2(tw);
      if (pw !== undefined) metrics.priceWeighted = round2(pw);
      if (cost !== undefined) metrics.costPerTask = Number(cost.toFixed(4));
      if (hrs !== undefined) metrics.timeHours = round2(hrs);

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(score),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
