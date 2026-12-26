import {
  cleanLtxCell,
  firstNum,
  fetchArxivHtml,
  parseAllHtmlTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2601.13398';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Llama-3.2-1B-Instruct') return 'Llama 3.2 1B';
  if (s === 'DeepSeek_R1_Distill_Qwen_1.5B') return 'DeepSeek-R1-Distill-Qwen-1.5B';
  if (s === 'Phi_3_mini_128k_instruct') return 'Phi-3-mini-128k-instruct';
  if (s === 'Phi_3.5_mini_instruct') return 'Phi-3.5-mini';
  if (s === 'Mistral_7B_Instruct_v0.3') return 'Mistral-7B-Instruct-v0.3';
  if (s === 'Qwen2.5_7B_Instruct') return 'Qwen2.5-7B-Instruct';
  if (s === 'Llama_3.1_8B_Instruct') return 'Llama 3.1 8B';
  if (s === 'DeepSeek_R1_Distill_Qwen_14B') return 'DeepSeek-R1-Distill-Qwen-14B';
  if (s === 'QwQ_32B') return 'QwQ-32B';
  if (s === 'Qwen2.5_Coder_32B_Instruct') return 'Qwen2.5-Coder-32B-Instruct';
  if (s === 'DeepSeek_R1_Distill_Qwen_32B') return 'DeepSeek-R1-Distill-Qwen-32B';
  if (s === 'deepseek_coder_33b_instruct') return 'DeepSeek Coder 33B';
  return s.replace(/_/g, '-');
}

export default {
  benchmark: 'roundtripcodeeval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RoundTripCodeEval (arXiv:${ARXIV}, Table 3), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    ae: { name: 'Arithmetic Encoding (AE)', group: 'Algorithms', unit: '%', better: 'higher' },
    lzw: { name: 'LZW Compression (LZW)', group: 'Algorithms', unit: '%', better: 'higher' },
    rle: { name: 'Run-Length Encoding (RLE)', group: 'Algorithms', unit: '%', better: 'higher' },
    huff: { name: 'Huffman Coding (HUFF)', group: 'Algorithms', unit: '%', better: 'higher' },
  },
  headline:
    'Overall mean RoundTripCodeEval score (%) averaged across all four compression algorithms (AE, LZW, RLE, and HUFF) from Table 3 of arXiv:2601.13398, with per-algorithm averages (combining forward/inverse EM, Edit Similarity, and Pass@5) in parts. Higher is better.',
  aliases: {
    'Llama 3.2 1B': 'llama-3-2-1b',
    'DeepSeek-R1-Distill-Qwen-1.5B': 'deepseek-r1-distill-qwen-1-5b',
    'Phi-3-mini-128k-instruct': 'phi-3-mini-128k-instruct',
    'Phi-3.5-mini': 'phi-3-5-mini',
    'Mistral-7B-Instruct-v0.3': 'mistral-7b-instruct-v0-3',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
    'Llama 3.1 8B': 'llama-3-1-8b',
    'DeepSeek-R1-Distill-Qwen-14B': 'deepseek-r1-distill-qwen-14b',
    'QwQ-32B': 'qwq-32b',
    'Qwen2.5-Coder-32B-Instruct': 'qwen2-5-coder-32b-instruct',
    'DeepSeek-R1-Distill-Qwen-32B': 'deepseek-r1-distill-qwen-32b',
    'DeepSeek Coder 33B': 'deepseek-coder-33b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /O\/P Pred/i.test(r.join(' ')) && /Average/i.test(r.join(' '))),
    );
    if (!t) throw new Error('roundtripcodeeval: Table 3 not found');

    const byModel = new Map<string, { ae?: number; lzw?: number; rle?: number; huff?: number }>();
    for (const r of t.rows.slice(2)) {
      if (r.length < 16) continue;
      const raw = cleanLtxCell(r[0]);
      const alg = cleanLtxCell(r[2]).toUpperCase();
      const avg = firstNum(r[15]);
      if (!raw || avg === undefined) continue;
      const model = mapModel(raw);
      const rec = byModel.get(model) ?? {};
      if (alg === 'AE') rec.ae = avg;
      else if (alg === 'LZW') rec.lzw = avg;
      else if (alg === 'RLE') rec.rle = avg;
      else if (alg === 'HUFF') rec.huff = avg;
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (rec.ae === undefined || rec.lzw === undefined || rec.rle === undefined || rec.huff === undefined) continue;
      rows.push({
        model,
        score: round((rec.ae + rec.lzw + rec.rle + rec.huff) / 4, 2),
        metrics: { ae: rec.ae, lzw: rec.lzw, rle: rec.rle, huff: rec.huff },
      });
    }
    if (rows.length !== 15) throw new Error(`roundtripcodeeval: expected 15 models, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
