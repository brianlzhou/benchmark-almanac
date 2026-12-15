import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.957.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.04362';

export default {
  benchmark: 'dim-bench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DIM-Bench (ACL 2025, Table 3), licensed under CC BY 4.0.',
  parts: {
    rewriting: { name: 'Rewriting', group: 'By Instruction', unit: '%', better: 'higher' },
    proofreading: { name: 'Proofreading', group: 'By Instruction', unit: '%', better: 'higher' },
    translation: { name: 'Translation', group: 'By Instruction', unit: '%', better: 'higher' },
    style_transfer: { name: 'Style Transfer', group: 'By Instruction', unit: '%', better: 'higher' },
    reasoning: { name: 'Reasoning', group: 'By Input', unit: '%', better: 'higher' },
    code_generation: { name: 'Code Generation', group: 'By Input', unit: '%', better: 'higher' },
    math: { name: 'Math', group: 'By Input', unit: '%', better: 'higher' },
    bias_detection: { name: 'Bias Detection', group: 'By Input', unit: '%', better: 'higher' },
    question_answering: { name: 'Question Answering', group: 'By Input', unit: '%', better: 'higher' },
  },
  headline:
    'Mean instruction-following accuracy (%) across all 20 instruction-by-input distraction cells in Table 3 of the DIM-Bench paper (ACL 2025), converted from 0-to-1 proportions to percentages. Higher is better. Appendix B specifies gpt-4o-2024-08-06, gpt-4o-mini-2024-07-18, Llama-3.1-8B-Instruct, and Llama-3.1-70B-Instruct. Undated GPT-3.5 is guarded.',
  aliases: {
    'GPT-4o (2024-08-06)': 'gpt-4o-aug-2024',
    'GPT-4o-mini (2024-07-18)': 'gpt-4o-mini',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Llama-3.1-70B-Instruct': 'llama-3-1-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Llama 3\.1 8B Inst\./i, /Table 3:/i, 6000);
    const blocks: { model: string; rows: Record<string, number[]> }[] = [];
    let cur: { model: string; rows: Record<string, number[]> } | null = null;

    const modelHeaderRe = /^\s*(Llama 3\.1 8B Inst\.|Llama 3\.1 70B Inst\.|GPT-3\.5|GPT-4o-mini|GPT-4o)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const hm = line.match(modelHeaderRe);
      if (hm) {
        cur = { model: hm[1], rows: {} };
        blocks.push(cur);
        continue;
      }
      if (!cur) continue;
      const parsed = parsePdfRows(line, { minNums: 5, maxNums: 5 });
      if (parsed.length !== 1) continue;
      const key = parsed[0].label.toLowerCase();
      if (/^(?:rewriting|proofreading|translation|style transfer)$/.test(key)) {
        cur.rows[key] = parsed[0].nums.map((v) => v * 100);
      }
    }

    const avg = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    const out: LeaderboardRow[] = [];
    for (const b of blocks) {
      const r = b.rows;
      if (!r.rewriting || !r.proofreading || !r.translation || !r['style transfer']) continue;
      const mat = [r.rewriting, r.proofreading, r.translation, r['style transfer']];
      let model = b.model;
      if (model === 'Llama 3.1 8B Inst.') model = 'Llama-3.1-8B-Instruct';
      else if (model === 'Llama 3.1 70B Inst.') model = 'Llama-3.1-70B-Instruct';
      else if (model === 'GPT-4o-mini') model = 'GPT-4o-mini (2024-07-18)';
      else if (model === 'GPT-4o') model = 'GPT-4o (2024-08-06)';
      else model = guardSnapshot(model);
      out.push({
        model,
        score: avg(mat.flat()),
        metrics: {
          rewriting: avg(r.rewriting),
          proofreading: avg(r.proofreading),
          translation: avg(r.translation),
          style_transfer: avg(r['style transfer']),
          reasoning: avg(mat.map((row) => row[0])),
          code_generation: avg(mat.map((row) => row[1])),
          math: avg(mat.map((row) => row[2])),
          bias_detection: avg(mat.map((row) => row[3])),
          question_answering: avg(mat.map((row) => row[4])),
        },
      });
    }
    if (out.length !== 5) throw new Error(`dim-bench: expected 5 rows, got ${out.length}`);
    return out;
  },
} satisfies Leaderboard;
