import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1853.pdf';

const MODEL_MAP: Record<string, string> = {
  'O3': 'o3',
  'Sonnet 4.5': 'Claude Sonnet 4.5',
  'Phi-4': 'Phi-4',
  'Qwen2.5 VL 72B': 'Qwen2.5-VL-72B-Instruct',
  'Llama 3.1 70B': 'Llama-3.1-70B-Instruct',
  'QwenLong L1 32B': 'QwenLong-L1-32B',
  'Qwen2.5 32B': 'Qwen2.5-32B-Instruct',
  'Gemma 3 27B': 'Gemma 3 27B',
  'Qwen2.5 VL 32B': 'Qwen2.5-VL-32B-Instruct',
  'ERNIE 4.5 300B': 'ERNIE-4.5-300B-A47B',
  'InternLM2.5 20B': 'InternLM2.5-20B-Chat',
  'InternLM3 8B': 'InternLM3-8B-Instruct',
  'DeepSeek V3.2': 'DeepSeek-V3.2',
  'Qwen2.5 72B': 'Qwen2.5-72B-Instruct',
  'Hunyuan A13B': 'Hunyuan-A13B-Instruct',
  'Qwen3 30B-A3B': 'Qwen3-30B-A3B',
  'ERNIE 4.5 21B': 'ERNIE-4.5-21B-A3B',
};

const board: Leaderboard = {
  benchmark: 'market-bench-trade',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1853/',
  feed: FEED,
  terms: 'Table 2 from the Market-Bench ACL 2026 paper (2026.acl-long.1853, ACL Anthology, CC BY 4.0).',
  headline: 'Cumulative profit (Pi) across the 20-agent Market-Bench simulation from Table 2, with net profit margin, risk-adjusted return, operational stability, and cognitive alignment metrics in stats.',
  stats: {
    npm: { name: 'Net Profit Margin (NPM)', unit: 'score', better: 'higher' },
    rar: { name: 'Risk-Adjusted Return (RAR)', unit: 'score', better: 'higher' },
    iei: { name: 'Inventory Efficiency Index (IEI)', unit: 'score', better: 'higher' },
    stockoutRate: { name: 'Stockout Rate', unit: 'score', better: 'lower' },
    bidEff: { name: 'Bid Efficiency', unit: 'score', better: 'higher' },
    osi: { name: 'Operational Stability Index (OSI)', unit: 'score', better: 'higher' },
    fillRate: { name: 'Fill Rate', unit: 'score', better: 'higher' },
    mms: { name: 'Marketing Message Score (MMS)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Economics\s+Operation\s+Cognitive/, /Table 2:\s*Performance Metrics of Different Models/, 5000);
    const rows: LeaderboardRow[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(?:(?:Closed|Source|Model|Open)\s+)?([A-Za-z][A-Za-z0-9.\- ]+?)\s*\([^)]+\)\s+(-?\d+\.\d+)\s+(-?\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]).replace(/^(?:Closed|Source|Model|Open)\s+/i, '');
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[3]),
        metrics: {
          npm: round(Number(m[2]), 3),
          rar: round(Number(m[4]), 3),
          iei: round(Number(m[5]), 3),
          stockoutRate: round(Number(m[6]), 3),
          bidEff: round(Number(m[7]), 3),
          osi: round(Number(m[8]), 3),
          fillRate: round(Number(m[9]), 3),
          mms: round(Number(m[10]), 3),
        },
      });
    }

    if (rows.length < 20) throw new Error(`market-bench-trade: expected 20 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
