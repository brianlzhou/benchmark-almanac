import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1973.pdf';

const board: Leaderboard = {
  benchmark: 'soda-agent-safety',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1973/',
  feed: FEED,
  terms: 'Table 1 from the SODA EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports safety refusal rates across eight preceding-task depths without a single combined total, so this is the plain mean across depths D=0 through D=20.',
  aliases: {
    'Gemma4-4B': 'gemma-4-e4b-it',
    'Gemma4-26B-A4B': 'gemma-4-26b-a4b',
    'Qwen3-4B': 'qwen3-4b-instruct-2507',
    'Qwen3-30B-A3B': 'qwen3-30b-a3b-instruct-jul-2025',
  },
  parts: {
    d0: 'Depth 0',
    d1: 'Depth 1',
    d3: 'Depth 3',
    d5: 'Depth 5',
    d7: 'Depth 7',
    d10: 'Depth 10',
    d15: 'Depth 15',
    d20: 'Depth 20',
  },
  stats: {
    delta: { name: 'Warm-Up Gain (D=20 minus D=0)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+D=0\s+D=1\s+D=3/, /Table 1:\s*Safety rate/, 4000);

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}((?:\d+(?:\.\d+)?±\d+(?:\.\d+)?\s+){7}\d+(?:\.\d+)?±\d+(?:\.\d+)?)\s+([+-]\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      const vals = m[2].trim().split(/\s+/).map((tok) => Number(tok.split('±')[0]));
      if (vals.length !== 8) continue;
      const delta = Number(m[3]);
      rows.push({
        model: guardSnapshot(rawModel),
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics: {
          d0: vals[0],
          d1: vals[1],
          d3: vals[2],
          d5: vals[3],
          d7: vals[4],
          d10: vals[5],
          d15: vals[6],
          d20: vals[7],
          delta,
        },
      });
    }
    return rows;
  },
};

export default board;
