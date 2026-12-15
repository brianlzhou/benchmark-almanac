import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.878.pdf';

// Table 2 explicitly pins GPT-5-2025-08-07 and GPT-5.1-2025-11-13.
// Undated Gemini-2.5-Pro, Gemini-2.5-Flash, GPT-4o, Gemini-2.0-Flash-Thinking, and Gemini-2.0-Flash
// are kept unmatched via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'GPT-5-2025-08-07': 'gpt-5-2025-08-07',
  'GPT-5.1-2025-11-13': 'gpt-5.1-2025-11-13',
  'Claude-3.7-Sonnet': 'Claude 3.7 Sonnet',
  'Gemini-2.0-Flash-Thinking': 'Gemini 2.0 Flash Thinking (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'v-mage',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.878/',
  feed: FEED,
  terms: 'Table 2 from the V-MAGE Findings of ACL 2026 paper (2026.findings-acl.878, ACL Anthology, CC BY 4.0).',
  headline: 'Average Elo rating across five dynamic visual video games (Flappybird, Pong, Race, Supermario, and Tempestrun) from Table 2, with per-game Elo scores in parts and average score ratio relative to human baseline in stats.',
  parts: {
    flappybird: 'Flappybird',
    pong: 'Pong',
    race: 'Race',
    supermario: 'Supermario',
    tempestrun: 'Tempestrun',
  },
  stats: {
    avgRatio: { name: 'Average Human Performance Ratio', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Table 2:\s*Performance comparison across different games based on the ELO ranking system/,
      /varying score/,
      6000,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(
        /^([A-Za-z][A-Za-z0-9._-]+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+([\d.]+)$/,
      );
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (isRefRow(label)) continue;
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: Number(m[7]),
        metrics: {
          flappybird: Number(m[2]),
          pong: Number(m[3]),
          race: Number(m[4]),
          supermario: Number(m[5]),
          tempestrun: Number(m[6]),
          avgRatio: Number(m[8]),
        },
      });
    }
    if (rows.length < 17) throw new Error(`v-mage: expected 17 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
