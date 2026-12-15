import { cleanCell, pdfText, round, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2610.06354';
const PAPER_URL = 'https://arxiv.org/abs/2610.06354';

export default {
  benchmark: 'graphdecisionbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from GraphDecisionBench (arXiv:2610.06354, Table 2).',
  parts: {
    arxivT: { name: 'ogbn-arxiv Text Only (T)', group: 'ogbn-arxiv', unit: '%', better: 'higher' },
    arxivG: { name: 'ogbn-arxiv Graph Only (G)', group: 'ogbn-arxiv', unit: '%', better: 'higher' },
    arxivTG: { name: 'ogbn-arxiv Text+Graph (TG)', group: 'ogbn-arxiv', unit: '%', better: 'higher' },
    arxivBAG: { name: 'ogbn-arxiv BAG', group: 'ogbn-arxiv', unit: '%', better: 'higher' },
    arxivA: { name: 'ogbn-arxiv All (A)', group: 'ogbn-arxiv', unit: '%', better: 'higher' },
    starkT: { name: 'STaRK-Prime Text Only (T)', group: 'STaRK-Prime', unit: '%', better: 'higher' },
    starkG: { name: 'STaRK-Prime Graph Only (G)', group: 'STaRK-Prime', unit: '%', better: 'higher' },
    starkTG: { name: 'STaRK-Prime Text+Graph (TG)', group: 'STaRK-Prime', unit: '%', better: 'higher' },
    starkBAG: { name: 'STaRK-Prime BAG', group: 'STaRK-Prime', unit: '%', better: 'higher' },
    starkA: { name: 'STaRK-Prime All (A*)', group: 'STaRK-Prime', unit: '%', better: 'higher' },
  },
  headline:
    'Mean combined Text+Graph (TG) decision performance (%) averaged across ogbn-arxiv accuracy and STaRK-Prime Hit@1 for all 12 supported model configurations in Table 2 of the GraphDecisionBench paper (arXiv:2610.06354), with all ten matched input conditions in parts. Higher is better. Unsupported (U) configurations (Laya and Qwen3.5-4B candidate scoring) are excluded.',
  aliases: {
    'Qwen3.5-27B': 'qwen3-5-27b',
    'Qwen3.8-27B': 'qwen-3-8-27b',
    'Qwen2.5-72B-Instruct': 'qwen2-5-72b',
    'GPT-5.4': 'gpt-5-4',
    'GPT-6-Astra': 'gpt-6-astra',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 2\.\s*Graph-text decision performance/i,
      /Values are ogbn-arxiv accuracy/i,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s{2,}((?:\d+\s+){9}\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      let model = cleanCell(m[1]).replace(/\s+generation$/i, '');
      let setting: string | undefined;
      if (/^GPT-5\.4$/i.test(model)) setting = 'no reasoning';
      else if (/^GPT-6-Astra$/i.test(model)) setting = 'medium reasoning';
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      const [arxivT, arxivG, arxivTG, arxivBAG, arxivA, starkT, starkG, starkTG, starkBAG, starkA] = nums;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((arxivTG + starkTG) / 2, 2),
        metrics: { arxivT, arxivG, arxivTG, arxivBAG, arxivA, starkT, starkG, starkTG, starkBAG, starkA },
      });
    }
    if (rows.length !== 12) throw new Error(`graphdecisionbench: expected 12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
