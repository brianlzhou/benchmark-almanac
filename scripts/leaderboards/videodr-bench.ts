import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1881.pdf';

// Table 3 prints "Qwen3.5-397B-A13B" (Sec 4.1 prints "Qwen3.5-397B-A3B"), both typos for Qwen3.5-397B-A17B.
const MODEL_MAP: Record<string, string> = {
  'Gemini 2.5 Pro': 'Gemini 2.5 Pro',
  'GPT-5': 'GPT-5',
  'Claude-4.5-Sonnet': 'Claude Sonnet 4.5',
  'Qwen3.5-397B-A13B': 'Qwen3.5-397B-A17B',
  'Kimi K2.5': 'Kimi K2.5',
  'Qwen3-VL-30B-A3B-Instruct': 'Qwen3-VL-30B-A3B-Instruct',
  'Video-DeepResearch-30B-A3B': 'Video-DeepResearch-30B-A3B',
  'Qwen3.5-35B-A3B': 'Qwen3.5-35B-A3B',
  'Video-DeepResearch-35B-A3B': 'Video-DeepResearch-35B-A3B',
};

const board: Leaderboard = {
  benchmark: 'videodr-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1881/',
  feed: FEED,
  terms: 'Table 3 from the Video-DeepResearch Findings of EMNLP 2026 paper (2026.findings-emnlp.1881, ACL Anthology, CC BY 4.0).',
  parts: {
    knowledge: { name: 'Knowledge (KNL)', unit: '%' },
    entertainment: { name: 'Entertainment (ENT)', unit: '%' },
    daily: { name: 'Daily (DLY)', unit: '%' },
    gameSports: { name: 'Game and Sports (G&S)', unit: '%' },
    news: { name: 'News (NWS)', unit: '%' },
    other: { name: 'Other (OTH)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 3:\s*Main Results on Video Deep-Research Agent Benchmarks\./,
      /4\.2\s+Main Results/,
      4000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      if (/^\s*Improvement/i.test(line)) continue;
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ()+,]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].replace(/\s*\([^)]*\)\s*/g, '').trim();
      if (isRefRow(raw)) continue;
      const nums = m.slice(2, 11).map(Number);
      // nums[0] = Video-DR Acc; nums[1..6] = KNL, ENT, DLY, G&S, NWS, OTH; nums[7] = VideoDR-Bench Overall; nums[8] = Avg across both benchmarks.
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: nums[7],
        metrics: {
          knowledge: nums[1],
          entertainment: nums[2],
          daily: nums[3],
          gameSports: nums[4],
          news: nums[5],
          other: nums[6],
        },
      });
    }
    if (rows.length < 9) throw new Error('VideoDR-Bench Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
