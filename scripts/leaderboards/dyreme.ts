import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.acl-long.1218.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2510.09275';

const EXACT_CHECKPOINTS: Record<string, string> = {
  'GPT-5': 'GPT-5',
  'DeepSeek-V3': 'DeepSeek-V3-0324',
  'GPT-4o': 'GPT-4o-2024-11-20',
  'GPT-4o-mini': 'GPT-4o-mini-2024-07-18',
  'MedGemma-27B': 'MedGemma-27B-text-it',
  'WiNGPT2-9B': 'WiNGPT2-Gemma-2-9B-Chat',
  'Qwen3-32B': 'Qwen3-32B',
  'Gemma-3-27B': 'Gemma-3-27B-it',
  'GLM-4-32B': 'GLM-4-32B-0414',
  'Qwen2.5-32B': 'Qwen2.5-32B-Instruct',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
};

export default {
  benchmark: 'dyreme',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from DyReMe (ACL Anthology 2026.acl-long.1218, Table 1), licensed under CC BY 4.0.',
  stats: {
    static_avg: { name: 'Static Benchmark Average', unit: 'score', better: 'higher' },
    ddxplus: { name: 'DDXPlus (Static)', unit: 'score', better: 'higher' },
    dxbench: { name: 'DxBench (Static)', unit: 'score', better: 'higher' },
    dxy: { name: 'Dxy (Static)', unit: 'score', better: 'higher' },
    self_evolving: { name: 'Self-Evolving (Dynamic)', unit: 'score', better: 'higher' },
    dyval2: { name: 'DyVal2 (Dynamic)', unit: 'score', better: 'higher' },
  },
  headline:
    'Diagnostic accuracy (average of Top-1, Top-3, and Top-5 on a 0 to 100 scale) on the DyReMe dynamic medical consultation benchmark in Table 1 of ACL Anthology 2026.acl-long.1218, alongside static and competing dynamic baselines. Exact model checkpoints follow Appendix B.4.',
  aliases: {
    'GPT-5': 'gpt-5',
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'GPT-4o-2024-11-20': 'gpt-4o-nov-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'Qwen3-32B': 'qwen3-32b',
    'Gemma-3-27B-it': 'gemma-3-27b',
    'Qwen2.5-32B-Instruct': 'qwen2-5-32b',
    'Qwen2.5-7B-Instruct': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /DDXPlus\s+DxBench\s+Dxy\s+Avg\.\s+Self-Evolv/i,
      /Table 1:\s*Diagnostic accuracy/i,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s+\(\d{4}[a-z]?\)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)[+−-]\d+\.\d+%\s+(\d+\.\d+)[+−-]\d+\.\d+%\s+(\d+\.\d+)[+−-]\d+\.\d+%/,
      );
      if (!m) continue;
      const baseName = cleanCell(m[1]).replace(/[†‡*]+$/g, '').trim();
      const [ddx, dxb, dxy, statAvg, selfEv, dyval2, dyreme] = m.slice(2, 9).map(Number);
      const model = EXACT_CHECKPOINTS[baseName] ?? baseName;
      rows.push({
        model: guardSnapshot(model),
        score: dyreme,
        metrics: {
          static_avg: statAvg,
          ddxplus: ddx,
          dxbench: dxb,
          dxy,
          self_evolving: selfEv,
          dyval2,
        },
      });
    }
    if (rows.length !== 11) throw new Error(`dyreme: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
