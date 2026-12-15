import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, cleanCell, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.2062.pdf';

// Appendix explicitly lists Qwen/Qwen3-VL-8B-Instruct and Qwen/Qwen3-VL-32B-Instruct.
const MODEL_MAP: Record<string, string> = {
  'Qwen3VL-8B': 'Qwen3-VL-8B-Instruct',
  'Qwen3VL-32B': 'Qwen3-VL-32B-Instruct',
  'Qwen2.5VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Gemini3-flash': 'Gemini 3 Flash',
};

function parseInfactTable(section: string): Map<string, { base: number; avg: number }> {
  const map = new Map<string, { base: number; avg: number }>();
  for (const line of section.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9._-]+(?:\s+[A-Za-z0-9._-]+)?)\s*\([^)]+\)\s+((?:0\.\d{3}\s+){13}0\.\d{3})\s*$/);
    if (!m) continue;
    const raw = cleanCell(m[1]);
    const nums = m[2].trim().split(/\s+/).map(Number);
    if (nums.length !== 14) continue;
    map.set(raw, { base: round(nums[1] * 100, 1), avg: round(nums[13] * 100, 1) });
  }
  return map;
}

const board: Leaderboard = {
  benchmark: 'infact',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.2062/',
  feed: FEED,
  terms: 'Tables 2 and 3 from the INFACT ACL 2026 paper (2026.acl-long.2062, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean of Faithfulness Avg Score (Table 2) and Factuality Avg Score (Table 3), scaled from 0 to 1 to percentages, with clean-video Base accuracy in stats.',
  parts: {
    faithfulness: { name: 'Faithfulness Avg Score', group: 'Dimension' },
    factuality: { name: 'Factuality Avg Score', group: 'Dimension' },
  },
  stats: {
    faithBase: { name: 'Faithfulness Base Accuracy', unit: '%', better: 'higher' },
    factBase: { name: 'Factuality Base Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t2Sec = sliceBetween(text, /Table 2:\s*Faithfulness results on INFACT/, /Table 3:\s*Factuality results on INFACT/i, 8000);
    const t3Sec = sliceBetween(text, /Table 3:\s*Factuality results on INFACT/, /Figure 5:\s*Comparison of four representative/i, 8000);
    const faith = parseInfactTable(t2Sec);
    const fact = parseInfactTable(t3Sec);
    if (faith.size !== 14 || fact.size !== 14) {
      throw new Error(`infact: expected 14 models per table, got faith=${faith.size}, fact=${fact.size}`);
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, fa] of faith.entries()) {
      const fc = fact.get(raw);
      if (!fc) throw new Error(`infact: missing Table 3 entry for ${raw}`);
      const mapped = MODEL_MAP[raw] ?? guardSnapshot(raw);
      rows.push({
        model: mapped,
        setting: 'Zero-shot (16 frames)',
        score: round((fa.avg + fc.avg) / 2, 2),
        metrics: {
          faithfulness: fa.avg,
          factuality: fc.avg,
          faithBase: fa.base,
          factBase: fc.base,
        },
      });
    }
    return rows;
  },
};

export default board;
