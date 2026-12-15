import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.01678';

const MODEL_MAP: Record<string, string> = {
  'Claude-4-Sonnet': 'Claude Sonnet 4',
  'Qwen3-235B': 'Qwen3-235B-A22B',
};

export default {
  benchmark: 'heurekabench',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HeurekaBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 and 7.`,
  headline: 'sc-HeurekaBench MCQ accuracy (%) for Biomni planner models and direct Claude Sonnet 4 baseline from Tables 2 and 7, with MCQ recall, precision, and open-ended correctness (1-5) in stats.',
  stats: {
    mcqRecall: { name: 'MCQ Recall', unit: '%', better: 'higher' },
    mcqPrecision: { name: 'MCQ Precision', unit: '%', better: 'higher' },
    oeqCorrectness: { name: 'OEQ Correctness (1-5)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Biomni agent/i.test(x.caption));
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /baseline and agentic/i.test(x.caption));
    if (!t2) throw new Error('heurekabench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const acc = firstNum(r[3]);
      if (acc === undefined) continue;
      let base = raw;
      let setting: string | undefined;
      if (/^Qwen3-235B-\s*thinking$/i.test(base)) {
        base = 'Qwen3-235B-A22B';
        setting = 'thinking';
      } else {
        base = MODEL_MAP[base] ?? base;
      }
      const metrics: Record<string, number> = {};
      const corr = firstNum(r[2]); if (corr !== undefined) metrics.oeqCorrectness = round(corr, 2);
      const rec = firstNum(r[4]); if (rec !== undefined) metrics.mcqRecall = round(rec, 2);
      const prec = firstNum(r[5]); if (prec !== undefined) metrics.mcqPrecision = round(prec, 2);
      rows.push({
        model: guardSnapshot(base),
        harness: 'Biomni',
        score: round(acc, 2),
        ...(setting ? { setting } : {}),
        trials: 3,
        metrics,
      });
    }

    if (t7) {
      for (const r of t7.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw) || /Biomni/i.test(raw)) continue;
        const acc = firstNum(r[2]);
        if (acc === undefined) continue;
        const metrics: Record<string, number> = {};
        const corr = firstNum(r[1]); if (corr !== undefined) metrics.oeqCorrectness = round(corr, 2);
        const rec = firstNum(r[3]); if (rec !== undefined) metrics.mcqRecall = round(rec, 2);
        const prec = firstNum(r[4]); if (prec !== undefined) metrics.mcqPrecision = round(prec, 2);
        rows.push({
          model: guardSnapshot(MODEL_MAP[raw] ?? raw),
          score: round(acc, 2),
          metrics,
        });
      }
    }

    if (rows.length < 8) throw new Error(`heurekabench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
