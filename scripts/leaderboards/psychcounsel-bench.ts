import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.01611';

const MODEL_MAP: Record<string, string> = {
  'Llama2-13B-hf': 'Llama-2-13B',
  'Llama2-70B-chat-hf': 'Llama-2-70B-Chat',
  'Llama3.1-8B': 'Llama-3.1-8B',
  'Llama3.1-70B-Instruct': 'Llama-3.1-70B-Instruct',
  'Llama3.3-70B-Instruct': 'Llama-3.3-70B-Instruct',
  'Gemma3-12B': 'Gemma-3-12B',
  'Gemma3-27b-it': 'Gemma-3-27B-IT',
};

export default {
  benchmark: 'psychcounsel-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PsychCounsel-Bench (arXiv:${ARXIV}) HTML Tables 2 and 3, licensed under CC BY 4.0.`,
  headline: 'Top-1 accuracy (%) on PsychCounsel-Bench from Table 3, with Top-2 accuracy and weighted F1, precision, and recall in stats.',
  stats: {
    top2Acc: { name: 'Top-2 Accuracy', unit: '%', better: 'higher' },
    weightedF1: { name: 'Weighted F1', unit: '%', better: 'higher' },
    weightedPrecision: { name: 'Weighted Precision', unit: '%', better: 'higher' },
    weightedRecall: { name: 'Weighted Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const roster = tables.find((x) => /^Table 2\b/.test(x.caption) && x.rows[0]?.join('|') === 'Open-source LLMs|Closed-source APIs');
    if (!roster) throw new Error('PsychCounsel-Bench Table 2 missing');
    const weights = new Map<string, boolean>();
    for (const [open, closed] of roster.rows.slice(1)) {
      if (open) weights.set(open, true);
      if (closed) weights.set(closed, false);
    }
    const t = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Performance of different LLMs on the PsychCounsel-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('psychcounsel-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const top1 = firstNum(r[1]);
      if (top1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const top2 = firstNum(r[2]);
      const f1 = firstNum(r[3]);
      const prec = firstNum(r[4]);
      const rec = firstNum(r[5]);
      if (top2 !== undefined) metrics.top2Acc = round(top2, 2);
      if (f1 !== undefined) metrics.weightedF1 = round(f1, 2);
      if (prec !== undefined) metrics.weightedPrecision = round(prec, 2);
      if (rec !== undefined) metrics.weightedRecall = round(rec, 2);

      // Table 3 lowercases the B in Gemma3-27B-it.
      const open = weights.get(raw === 'Gemma3-27b-it' ? 'Gemma3-27B-it' : raw);
      if (open === undefined) throw new Error('PsychCounsel-Bench missing weight label for ' + raw);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(top1, 2),
        open,
        metrics,
      });
    }
    if (rows.length < 16) throw new Error(`psychcounsel-bench: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
