import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.05139';

const MODEL_MAP: Record<string, string> = {
  'O4-mini': 'o4-mini',
  'Claude-haiku-4.5': 'Claude Haiku 4.5',
  'Claude-sonnet-4.5': 'Claude Sonnet 4.5',
  'Claude-opus-4.7': 'Claude Opus 4.7',
  'Gemini-3.1-pro': 'Gemini 3.1 Pro Preview',
};

const leaderboard: Leaderboard = {
  benchmark: 'skill2-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Overall Skill-Bench cross-skill performance average (%) across Low, Medium, and High entropy tiers (Table 2)',
  terms: `Scores parsed from Table 2 of the Skill2-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    low: { name: 'Low', note: 'Low-entropy cross-skill tier accuracy (%)' },
    medium: { name: 'Medium', note: 'Medium-entropy cross-skill tier accuracy (%)' },
    high: { name: 'High', note: 'High-entropy cross-skill tier accuracy (%)' },
  },
  stats: {
    singleSkillAvg: { name: 'Single-Skill Avg', note: 'Mean accuracy across five verifiable domains in single-skill setting (%)', unit: '%', better: 'higher' },
    crossSkillAvg: { name: 'Cross-Skill Avg', note: 'Mean accuracy across five verifiable domains in cross-skill setting (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+2\b/i.test(tbl.caption) && tbl.rows.some((r) => /Skill-Bench Performance/i.test(r.join(' '))));
    if (!t) throw new Error('skill2-bench: Table 2 not found');

    const byModel = new Map<string, LeaderboardRow>();
    for (const r of t.rows) {
      if (r.length < 13) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|#)/i.test(raw)) continue;
      const overall = firstNum(r[12] ?? '');
      if (overall === undefined) continue;

      const model = MODEL_MAP[raw] ?? raw;
      const settingSym = (r[1] ?? '').trim();
      const domAvg = firstNum(r[7] ?? '');
      const low = firstNum(r[9] ?? '');
      const med = firstNum(r[10] ?? '');
      const high = firstNum(r[11] ?? '');

      let entry = byModel.get(model);
      if (!entry) {
        const metrics: Record<string, number> = {};
        if (low !== undefined) metrics.low = round2(low);
        if (med !== undefined) metrics.medium = round2(med);
        if (high !== undefined) metrics.high = round2(high);
        entry = { model, score: round2(overall), metrics };
        byModel.set(model, entry);
      }
      if (domAvg !== undefined) {
        if (settingSym.includes('∘')) entry.metrics!.crossSkillAvg = round2(domAvg);
        else entry.metrics!.singleSkillAvg = round2(domAvg);
      }
    }
    return [...byModel.values()];
  },
};

export default leaderboard;
