import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1035.pdf';

// Section 5.1 specifies full model variants
const MODEL_MAP: Record<string, string> = {
  'Qwen3-235B': 'Qwen3-235B-A22B-Instruct',
  'Kimi-K2': 'Kimi-K2-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'inslogicbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1035/',
  feed: FEED,
  terms: 'Table 4 from the InsLogicBench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Insurance claims adjudication accuracy (%) on InsLogicBench (Table 4), with clause citation precision, recall, F1, and explanation coverage in stats.',
  stats: {
    precision: { name: 'Clause Citation Precision', unit: '%', better: 'higher' },
    recall: { name: 'Clause Citation Recall', unit: '%', better: 'higher' },
    f1: { name: 'Clause Citation F1', unit: '%', better: 'higher' },
    coverage: { name: 'Explanation Coverage', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Prec\.\s+Rec\.\s+F1\s+Cov\.\s+Acc\./, /Table 4:\s*Main results on InsLogicBench/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(DeepSeek-R1|Qwen3-235B|GPT-5\.1|GLM-4\.6|GPT-OSS-120B|Kimi-K2|Qwen3-32B|Qwen2\.5-72B)\s+(0\.\d{2})\s+(0\.\d{2})\s+(0\.\d{2})\s+(0\.\d{2})\s+(0\.\d{2})\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(Number(m[6]) * 100, 1),
        metrics: {
          precision: round(Number(m[2]) * 100, 1),
          recall: round(Number(m[3]) * 100, 1),
          f1: round(Number(m[4]) * 100, 1),
          coverage: round(Number(m[5]) * 100, 1),
        },
      });
    }
    if (rows.length < 8) throw new Error(`InsLogicBench Table 4 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
