import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.19864';

const MODEL_MAP: Record<string, string> = {
  'gemma2 9B': 'Gemma-2-9B',
  'llama-3.3-70B': 'Llama-3.3-70B-Instruct',
  'mixtral-8x7B': 'Mixtral-8x7B-Instruct-v0.1',
};

export default {
  benchmark: 'sodbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SODBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: 'The paper reports BLEU, GLEU, ROUGE-L, and METEOR separately (0 to 1 scale), so this is their unweighted mean from Table 1, with all four metrics in parts.',
  parts: {
    bleu: { name: 'BLEU', group: 'Metric' },
    gleu: { name: 'GLEU', group: 'Metric' },
    rougeL: { name: 'ROUGE-L', group: 'Metric' },
    meteor: { name: 'METEOR', group: 'Metric' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /Mean evaluation metrics/i.test(x.caption),
    );
    if (!t) throw new Error('sodbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const bleu = firstNum(r[1]);
      const gleu = firstNum(r[2]);
      const rougeL = firstNum(r[3]);
      const meteor = firstNum(r[4]);
      if (bleu === undefined || gleu === undefined || rougeL === undefined || meteor === undefined) continue;

      const score = round((bleu + gleu + rougeL + meteor) / 4, 3);
      // Section 3 / Appendix B: Mixtral-8x7B used 1-shot due to context window limit; others used 4-shot.
      const setting = /mixtral/i.test(raw) ? '1-shot' : '4-shot';
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        setting,
        score,
        metrics: {
          bleu: round(bleu, 3),
          gleu: round(gleu, 3),
          rougeL: round(rougeL, 3),
          meteor: round(meteor, 3),
        },
      });
    }
    if (rows.length < 5) throw new Error(`sodbench: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
