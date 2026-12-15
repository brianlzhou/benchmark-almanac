import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.29447';

export default {
  benchmark: 'gui-robusteval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from GUI-RobustEval (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline:
    'Unweighted mean Post-Error Success Rate (%) across error depths 0, 1, 3, and 5 from Table 2, with per-depth success rates in parts and Error-Awareness Rate in stats.',
  parts: {
    depth0: { name: 'Error Depth 0', group: 'Error Depth' },
    depth1: { name: 'Error Depth 1', group: 'Error Depth' },
    depth3: { name: 'Error Depth 3', group: 'Error Depth' },
    depth5: { name: 'Error Depth 5', group: 'Error Depth' },
  },
  stats: {
    awareness: { name: 'Error-Awareness Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Evaluation results on GUI-RobustEval/i.test(x.caption),
    );
    if (!t2) throw new Error('gui-robusteval: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Proprietary|Open-Source/i.test(raw)) continue;

      const d0 = firstNum(r[1]);
      const d1 = firstNum(r[2]);
      const d3 = firstNum(r[3]);
      const d5 = firstNum(r[4]);
      const awareness = firstNum(r[5]);
      if (d0 === undefined || d1 === undefined || d3 === undefined || d5 === undefined) continue;

      const score = round((d0 + d1 + d3 + d5) / 4, 2);
      const metrics: Record<string, number> = {
        depth0: round(d0, 2),
        depth1: round(d1, 2),
        depth3: round(d3, 2),
        depth5: round(d5, 2),
      };
      if (awareness !== undefined) metrics.awareness = round(awareness, 2);

      // Jedi-7B w/ GPT 5.1 combines a grounding model and planner LLM; keep as a multi-model blend.
      if (/^Jedi-7B\s+w\/\s+GPT\s*5\.1$/i.test(raw)) {
        rows.push({
          model: 'Jedi-7B w/ GPT-5.1',
          models: ['Jedi-7B', 'GPT-5.1'],
          score,
          metrics,
        });
        continue;
      }

      const norm = /^GPT\s+5\.1$/i.test(raw) ? 'GPT-5.1' : raw;
      rows.push({
        model: guardSnapshot(norm),
        score,
        metrics,
      });
    }

    if (rows.length < 12) throw new Error(`gui-robusteval: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
