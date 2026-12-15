import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.acl-long.504.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.01262';

interface HiRow {
  model: string;
  method: string;
  nums: number[];
}

function parseHiTable(sec: string): HiRow[] {
  const rawRows: { method: string; nums: number[] }[] = [];
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(
      /(0-shot|3-shot|BM25|Contriever|SFT\+DPO|SFT|DPO)\s+((?:\d+(?:\.\d+)?\s+){9}\d+(?:\.\d+)?)\s*$/,
    );
    if (!m) continue;
    rawRows.push({
      method: m[1],
      nums: m[2].trim().split(/\s+/).map(Number),
    });
  }
  if (rawRows.length !== 23) {
    throw new Error(`hicupid: expected 23 rows, got ${rawRows.length}`);
  }
  // Exact block order in Tables 3 and 4: GPT-4o-mini (2), Llama-3.1-8B (7), Mistral-7B (7), Qwen-2.5-7B (7)
  const blocks: [string, number][] = [
    ['GPT-4o-mini', 2],
    ['Llama-3.1-8B', 7],
    ['Mistral-7B', 7],
    ['Qwen-2.5-7B', 7],
  ];
  const out: HiRow[] = [];
  let idx = 0;
  for (const [model, count] of blocks) {
    for (let k = 0; k < count; k++) {
      const r = rawRows[idx++];
      out.push({ model, method: r.method, nums: r.nums });
    }
  }
  return out;
}

export default {
  benchmark: 'hicupid',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from HiCUPID (ACL Anthology 2025.acl-long.504, Tables 3 and 4), licensed under CC BY 4.0.',
  headline:
    'Mean GPT-4o personalization judge score (SGPT Total, higher is better) averaged across Test Set 1 (Seen User, Table 3) and Test Set 2 (Unseen User, Table 4) under canonical zero-shot prompting for base models, with 3-shot, BM25, and Contriever means in stats. Section 5 specifies Llama-3.1-8B-Instruct and Qwen-2.5-7B-Instruct, while undated GPT-4o-mini and version-unspecified Mistral-7B-Instruct are guarded. Benchmark-trained SFT, DPO, and SFT+DPO variants are kept separate from base inference runs.',
  parts: {
    test1_total: { name: 'Test Set 1 Total (Seen User)', unit: 'score', better: 'higher' },
    test2_total: { name: 'Test Set 2 Total (Unseen User)', unit: 'score', better: 'higher' },
    test2_persona: { name: 'Test Set 2 Persona', group: 'Test Set 2', unit: 'score', better: 'higher' },
    test2_schedule: { name: 'Test Set 2 Schedule', group: 'Test Set 2', unit: 'score', better: 'higher' },
    test2_multi_info: { name: 'Test Set 2 Multi-Info', group: 'Test Set 2', unit: 'score', better: 'higher' },
  },
  stats: {
    test2_bleu: { name: 'Test Set 2 BLEU', unit: 'score', better: 'higher' },
    test2_rouge_l: { name: 'Test Set 2 ROUGE-L', unit: 'score', better: 'higher' },
    test2_llama_judge: { name: 'Test Set 2 Llama-3.2 Judge', unit: 'score', better: 'higher' },
    three_shot_score: { name: '3-Shot Mean SGPT Total', unit: 'score', better: 'higher' },
    bm25_score: { name: 'BM25 RAG Mean SGPT Total', unit: 'score', better: 'higher' },
    contriever_score: { name: 'Contriever RAG Mean SGPT Total', unit: 'score', better: 'higher' },
  },
  aliases: {
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Qwen-2.5-7B': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(
      text,
      /BLEU\s+ROUGE-L\s+GPT-4o Score \(SGPT\s*\)/i,
      /Table 3:\s*Results on Test Set 1/i,
      4500,
    );
    const sec2 = sliceBetween(
      text,
      /Table 3:\s*Results on Test Set 1[\s\S]{0,4500}BLEU\s+ROUGE-L\s+GPT-4o Score \(SGPT\s*\)/i,
      /Table 4:\s*Results on Test Set 2/i,
      9000,
    );
    const t1 = parseHiTable(sec1);
    const t2 = parseHiTable(sec2.slice(sec2.lastIndexOf('BLEU')));

    const rows: LeaderboardRow[] = [];
    const baseByModel = new Map<string, LeaderboardRow>();

    for (let i = 0; i < t1.length; i++) {
      const r1 = t1[i];
      const r2 = t2[i];
      if (r1.model !== r2.model || r1.method !== r2.method) {
        throw new Error(`hicupid: mismatch between Table 3 and Table 4 at row ${i}`);
      }
      const meanScore = round((r1.nums[5] + r2.nums[5]) / 2, 2);
      const baseModel = guardSnapshot(r1.model);
      const isTrained = /^(?:SFT|DPO|SFT\+DPO)$/.test(r1.method);

      if (r1.method === '0-shot' || isTrained) {
        const model = isTrained ? `${baseModel} (${r1.method})` : baseModel;
        const row: LeaderboardRow = {
          model,
          score: meanScore,
          metrics: {
            test1_total: r1.nums[5],
            test2_total: r2.nums[5],
            test2_persona: r2.nums[2],
            test2_schedule: r2.nums[3],
            test2_multi_info: r2.nums[4],
            test2_bleu: r2.nums[0],
            test2_rouge_l: r2.nums[1],
            test2_llama_judge: r2.nums[9],
          },
        };
        rows.push(row);
        if (!isTrained) baseByModel.set(baseModel, row);
      } else {
        const target = baseByModel.get(baseModel);
        if (!target || !target.metrics) {
          throw new Error(`hicupid: missing 0-shot base row for ${baseModel}`);
        }
        if (r1.method === '3-shot') target.metrics.three_shot_score = meanScore;
        else if (r1.method === 'BM25') target.metrics.bm25_score = meanScore;
        else if (r1.method === 'Contriever') target.metrics.contriever_score = meanScore;
      }
    }

    if (rows.length !== 13) {
      throw new Error(`hicupid: expected 13 rows (4 base + 9 trained), got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
