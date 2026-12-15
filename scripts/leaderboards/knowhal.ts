import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.03782';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.6-sol': 'GPT-5.6 Sol',
  'Doubao-Seed-2-Mini': 'Doubao-Seed-2.0-Mini',
};

const leaderboard: Leaderboard = {
  benchmark: 'knowhal',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall accuracy score (%) across 1,800 paired positive and negative multimodal hallucination questions (Table 2)',
  terms: `Scores parsed from Table 2 of the KnowHal paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    positiveAvg: { name: 'Positive Avg', note: 'Average accuracy across positive E/A/R/K questions (%)' },
    negativeAvg: { name: 'Negative Avg', note: 'Average accuracy across negative false-premise E/A/R/K questions (%)' },
  },
  stats: {
    hps: { name: 'HPS', note: 'Hallucination propensity score (%, lower is better)', unit: '%', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /HPS/i.test(r.join(' '))));
    if (!t) throw new Error('knowhal: Table 2 not found');

    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r.length < 13) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|closed-source|open-source)/i.test(raw)) continue;
      const overall = firstNum(r[11] ?? '');
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      const pos = firstNum(r[5] ?? '');
      const neg = firstNum(r[10] ?? '');
      const hps = firstNum(r[12] ?? '');
      if (pos !== undefined) metrics.positiveAvg = round2(pos);
      if (neg !== undefined) metrics.negativeAvg = round2(neg);
      if (hps !== undefined) metrics.hps = round2(hps);

      out.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round2(overall),
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
