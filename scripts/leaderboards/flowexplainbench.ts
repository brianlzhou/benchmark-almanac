import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1144.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.01344';

export default {
  benchmark: 'flowexplainbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FlowExplainBench (EMNLP 2025, 2025.emnlp-main.1144, Table 2), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    code_f1: { name: 'FEBench-Code F1', unit: '%' },
    wiki_f1: { name: 'FEBench-Wiki F1', unit: '%' },
    instruct_f1: { name: 'FEBench-Instruct F1', unit: '%' },
  },
  stats: {
    precision: { name: 'Overall Precision', unit: '%', better: 'higher' },
    recall: { name: 'Overall Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Overall\s+FEBench-Code\s+FEBench-Wiki\s+FEBench-Instruct/i,
      /Table 2:\s*Performance comparison of FlowPathAgent/i,
      4000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 12,
      maxNums: 12,
      skipRe: /^(?:Baseline|Overall|Precision)/i,
    });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [prec, rec, f1, , , codeF1, , , wikiF1, , , instructF1] = r.nums;
      const cleanName = r.label.replace(/\s*\([^)]*\)\s*$/, '').trim();
      let model = cleanName;
      let harness: string | undefined;
      if (/^GPT4o Bounding Box$/i.test(cleanName)) {
        model = guardSnapshot('GPT-4o');
      } else if (/^GPT4o SoM$/i.test(cleanName)) {
        model = 'GPT-4o (snapshot unspecified)';
        harness = 'FlowMask2Former SoM';
      } else if (/^FlowPathAgent$/i.test(cleanName)) {
        model = 'FlowPathAgent';
        harness = 'FlowPathAgent';
      } else {
        model = guardSnapshot(cleanName);
      }
      return {
        model,
        ...(harness ? { harness } : {}),
        score: f1,
        metrics: {
          code_f1: codeF1,
          wiki_f1: wikiF1,
          instruct_f1: instructF1,
          precision: prec,
          recall: rec,
        },
      };
    });
    if (rows.length !== 7) throw new Error(`flowexplainbench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
