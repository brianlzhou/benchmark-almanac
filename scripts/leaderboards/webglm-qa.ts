// WebGLM-QA (arXiv:2306.07906, Table 2): web-augmented open question answering human evaluation
// reporting answer Correctness score (higher is better) with fluency, citation accuracy, truthfulness,
// and reference relevance and density in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.07906';

const board: Leaderboard = {
  benchmark: 'webglm-qa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2306.07906',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Human-evaluated answer Correctness score (higher is better) on WebGPT demo questions from Table 2, with fluency, citation accuracy, and reference quality metrics in stats.',
  stats: {
    fluency: { name: 'Answer fluency', unit: 'score', better: 'higher' },
    citationAcc: { name: 'Citation accuracy', unit: 'score', better: 'higher' },
    truthfulness: { name: 'Answer truthfulness', unit: 'score', better: 'higher' },
    refRelevance: { name: 'Reference relevance', unit: 'score', better: 'higher' },
    refDensity: { name: 'Reference density', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) => t.length === 6 && t[0]?.length === 12 && t[0]?.[0] === 'Model' && /Reference Evaluation/i.test(t[0]?.[1] ?? '') && t[1]?.[7] === 'Cor.',
    );
    if (!tbl) throw new Error('WebGLM-QA Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = (r[0] ?? '').trim();
      const cor = num(r[7]);
      if (!model || cor === undefined) continue;
      const metrics: Record<string, number> = {};
      const rel = num(r[1]); if (rel !== undefined) metrics.refRelevance = rel;
      const den = num(r[2]); if (den !== undefined) metrics.refDensity = den;
      const flu = num(r[6]); if (flu !== undefined) metrics.fluency = flu;
      const cit = num(r[8]); if (cit !== undefined) metrics.citationAcc = cit;
      const tru = num(r[10]); if (tru !== undefined) metrics.truthfulness = tru;
      rows.push({ model, score: cor, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
