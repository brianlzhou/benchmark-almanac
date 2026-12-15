import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.815.pdf';
const PAPER_URL = 'https://aclanthology.org/2024.emnlp-main.815/';

export default {
  benchmark: 'lftqa-eval',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from LFTQA-Eval (EMNLP 2024, Table 2), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    fetaqa_comp: { name: 'FeTaQA Comprehensiveness', group: 'FeTaQA', unit: 'score', better: 'higher' },
    fetaqa_faith: { name: 'FeTaQA Faithfulness', group: 'FeTaQA', unit: 'score', better: 'higher' },
    qtsumm_comp: { name: 'QTSumm Comprehensiveness', group: 'QTSumm', unit: 'score', better: 'higher' },
    qtsumm_faith: { name: 'QTSumm Faithfulness', group: 'QTSumm', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean instance-level correlation with human faithfulness and comprehensiveness judgments across FeTaQA and QTSumm in Table 2 of the LFTQA-Eval paper (EMNLP 2024). Higher is better. For G-Eval LLM judges, comprehensiveness and faithfulness scores are taken from their corresponding prompt rows. Undated GPT-4o and GPT-4o-mini judge checkpoints are guarded.',
  aliases: {
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Metric\s+Comp\.\s+Faith\.\s+Comp\.\s+Faith\./i, /Table 2:/i, 3000);
    const leftSec = sec
      .split(/\r?\n/)
      .map((l) => l.slice(0, 58))
      .join('\n');
    const parsed = parsePdfRows(leftSec, { minNums: 4, maxNums: 4 });
    const rows: LeaderboardRow[] = [];

    const geval: Record<string, { comp?: number[]; faith?: number[] }> = {};
    for (const r of parsed) {
      const gm = r.label.match(/^G-Eval(.+?)\s+(Faith|Comp)\.?$/i);
      if (gm) {
        const rawJudge = gm[1].replace(/[−–—]/g, '-').trim();
        const dim = gm[2].toLowerCase() as 'faith' | 'comp';
        if (!geval[rawJudge]) geval[rawJudge] = {};
        geval[rawJudge][dim] = r.nums;
        continue;
      }
      const [fc, ff, qc, qf] = r.nums;
      rows.push({
        model: r.label,
        score: round((fc + ff + qc + qf) / 4, 3),
        metrics: { fetaqa_comp: fc, fetaqa_faith: ff, qtsumm_comp: qc, qtsumm_faith: qf },
      });
    }

    const judgeMap: Record<string, string> = {
      '4o-mini': 'GPT-4o-mini (snapshot unspecified)',
      '3.1-70B': 'Llama-3.1-70B-Instruct',
      '4o': 'GPT-4o (snapshot unspecified)',
    };
    for (const [key, pair] of Object.entries(geval)) {
      if (!pair.comp || !pair.faith) continue;
      const fc = pair.comp[0];
      const ff = pair.faith[1];
      const qc = pair.comp[2];
      const qf = pair.faith[3];
      rows.push({
        model: judgeMap[key] ?? key,
        harness: 'G-Eval',
        score: round((fc + ff + qc + qf) / 4, 3),
        metrics: { fetaqa_comp: fc, fetaqa_faith: ff, qtsumm_comp: qc, qtsumm_faith: qf },
      });
    }
    if (rows.length !== 9) throw new Error(`lftqa-eval: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
