import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.220.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2502.20730';

export default {
  benchmark: 'solutionbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from SolutionBench (ACL 2025, Tables 2 and 5 to 8), licensed under CC BY 4.0.',
  harnesses: 'system',
  parts: {
    analytical_avg: { name: 'Analytical Score (AS)', group: 'Summary', unit: 'score', better: 'higher' },
    technical_avg: { name: 'Technical Score (TS)', group: 'Summary', unit: 'score', better: 'higher' },
    env: { name: 'Environmental', group: 'Domains', unit: 'score', better: 'higher' },
    min: { name: 'Mining', group: 'Domains', unit: 'score', better: 'higher' },
    tra: { name: 'Transportation', group: 'Domains', unit: 'score', better: 'higher' },
    aer: { name: 'Aerospace', group: 'Domains', unit: 'score', better: 'higher' },
    tel: { name: 'Telecommunication', group: 'Domains', unit: 'score', better: 'higher' },
    arc: { name: 'Architecture', group: 'Domains', unit: 'score', better: 'higher' },
    wat: { name: 'Water', group: 'Domains', unit: 'score', better: 'higher' },
    far: { name: 'Farming', group: 'Domains', unit: 'score', better: 'higher' },
  },
  headline:
    'Mean engineering solution design score (0 to 100 scale) averaging Analytical Score (AS) and Technical Score (TS) across all eight engineering domains in Tables 2 and 5 to 8 of the SolutionBench paper (ACL 2025). Higher is better. Table 2 evaluates three direct reasoning models plus six RAG harnesses on Qwen2.5-7B-Instruct, and Tables 5 to 8 evaluate the same six RAG harnesses across four additional open-weight backbones.',
  aliases: {
    'o1-2024-12-17': 'o1',
    'QwQ-32B-Preview': 'qwq-32b-preview',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-0.5B-Instruct': 'qwen2-5-0-5b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const rows: LeaderboardRow[] = [];

    const avg = (arr: number[]) => round(arr.reduce((a, b) => a + b, 0) / arr.length, 2);
    const makeRow = (model: string, harness: string | undefined, nums: number[]): LeaderboardRow => {
      const asScores = [nums[0], nums[2], nums[4], nums[6], nums[8], nums[10], nums[12], nums[14]];
      const tsScores = [nums[1], nums[3], nums[5], nums[7], nums[9], nums[11], nums[13], nums[15]];
      return {
        model,
        ...(harness ? { harness } : {}),
        score: avg(nums),
        metrics: {
          analytical_avg: avg(asScores),
          technical_avg: avg(tsScores),
          env: avg([nums[0], nums[1]]),
          min: avg([nums[2], nums[3]]),
          tra: avg([nums[4], nums[5]]),
          aer: avg([nums[6], nums[7]]),
          tel: avg([nums[8], nums[9]]),
          arc: avg([nums[10], nums[11]]),
          wat: avg([nums[12], nums[13]]),
          far: avg([nums[14], nums[15]]),
        },
      };
    };

    const normalizeHarness = (raw: string): string =>
      raw
        .replace(/\s*\([^)]+\)\s*$/, '')
        .replace(/^Naïve-RAG$/i, 'Naive-RAG')
        .trim();

    // Table 2: Deep Reasoning Models + Qwen2.5-7B-Instruct RAG methods
    const sec2 = sliceBetween(text, /Deep Reasoning Models/i, /Table 2:/i, 4000);
    for (const r of parsePdfRows(sec2, { minNums: 16, maxNums: 16 })) {
      const name = r.label.replace(/\s*\([^)]+\)\s*$/, '').trim();
      if (/^(?:o1-2024-12-17|GLM-Zero-Preview|QwQ-32B-Preview)$/i.test(name)) {
        rows.push(makeRow(name, undefined, r.nums));
      } else {
        rows.push(makeRow('Qwen2.5-7B-Instruct', normalizeHarness(r.label), r.nums));
      }
    }

    // Tables 5-8: Additional backbones
    const extraTables: { backbone: string; endRe: RegExp }[] = [
      { backbone: 'Mistral-7B-Instruct-v0.3', endRe: /Table 5:\s*Main experimental results based on Mistral-7B-Instruct-v0\.3/i },
      { backbone: 'Llama-3.1-8B-Instruct', endRe: /Table 6:\s*Main experimental results based on Llama-3\.1-8B-Instruct/i },
      { backbone: 'Qwen2.5-3B-Instruct', endRe: /Table 7:\s*Main experimental results based on Qwen2\.5-3B-Instruct/i },
      { backbone: 'Qwen2.5-0.5B-Instruct', endRe: /Table 8:\s*Main experimental results based on Qwen2\.5-0\.5B-Instruct/i },
    ];
    for (const tb of extraTables) {
      const em = text.match(tb.endRe);
      if (!em || em.index === undefined) continue;
      const chunk = text.slice(Math.max(0, em.index - 2200), em.index);
      const sm = chunk.lastIndexOf('Single-round RAG Methods');
      if (sm < 0) continue;
      const sec = chunk.slice(sm);
      for (const r of parsePdfRows(sec, { minNums: 16, maxNums: 16 })) {
        rows.push(makeRow(tb.backbone, normalizeHarness(r.label), r.nums));
      }
    }

    if (rows.length < 30) throw new Error(`solutionbench: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
