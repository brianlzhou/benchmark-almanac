import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.468.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-235B': 'Qwen3-235B-A22B',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Zephyr-7B-β': 'Zephyr-7B-Beta',
};

const board: Leaderboard = {
  benchmark: 'sedm-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.468/',
  feed: FEED,
  terms: 'Table 1 from the SEDM Benchmark EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean decision accuracy (%) averaged across Utility Recovery, Social Gating, Matching Transfer, and Rank Transfer splits on the SEDM Benchmark (Table 1).',
  parts: {
    utilityRecovery: { name: 'Utility Recovery', unit: '%' },
    socialGating: { name: 'Social Gating', unit: '%' },
    matchingTransfer: { name: 'Matching Transfer', unit: '%' },
    rankTransfer: { name: 'Rank Transfer', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Util\.\s*Rec\.\s+Gating\s+Matching\s+Rank/, /Table 1:\s*Accuracy/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-β]+)\s{2,}(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const [u, g, ma, rk] = m.slice(2, 6).map(Number);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round((u + g + ma + rk) / 4, 2),
        metrics: {
          utilityRecovery: u,
          socialGating: g,
          matchingTransfer: ma,
          rankTransfer: rk,
        },
      });
    }
    if (rows.length < 7) throw new Error(`SEDM Benchmark Table 1 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
