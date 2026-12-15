import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, sliceBetween, guardSnapshot } from '../lib/boards/np-acl5a-tables.ts';

const ACL_URL = 'https://aclanthology.org/2026.findings-acl.1669/';
const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1669.pdf';

function normModel(raw: string): string {
  const s = raw.replace(/\s*\([^)]*\)\s*$/g, '').trim();
  const map: Record<string, string> = {
    'ChatGPT-4o': guardSnapshot('GPT-4o'),
    'ChatGPT-o3': 'o3',
    'ChatGPT-5': 'GPT-5',
    'Gemini-2.0-flash': guardSnapshot('Gemini 2.0 Flash'),
    'Gemini-2.5-pro': guardSnapshot('Gemini 2.5 Pro'),
    'Gemini-3-pro': 'Gemini 3 Pro',
    'Claude-3.5-sonnet': guardSnapshot('Claude 3.5 Sonnet'),
    'Claude-4-sonnet': 'Claude Sonnet 4',
    'Seed1.6': 'Doubao-Seed-1.6',
  };
  return map[s] ?? guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'pc-83k',
  static: 'paper',
  url: ACL_URL,
  feed: PDF_URL,
  terms: 'Table 2 from Findings of ACL 2026 (ACL Anthology, CC BY 4.0).',
  aliases: {
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  parts: {
    normal: { name: 'Normal', group: 'Difficulty', note: 'Accuracy (%) on Normal puzzles (difficulty <= 0.5, Table 2).' },
    hard: { name: 'Hard', group: 'Difficulty', note: 'Accuracy (%) on Hard puzzles (difficulty > 0.5, Table 2).' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const t2Sec = sliceBetween(text, /Model\s+Normal\s+Hard\s+Avg\./i, /Table\s+2:\s+Baseline performance on PC-83K/i, 6000);

    const rows: LeaderboardRow[] = [];
    for (const line of t2Sec.split(/\r?\n/)) {
      const right = line.length > 55 ? line.slice(55) : line;
      const m = right.match(/^\s*([A-Za-z0-9._-]+(?:\s*\([^)]*\))?)\s{2,}(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      rows.push({
        model: normModel(m[1]),
        score: Number(m[4]),
        metrics: {
          normal: Number(m[2]),
          hard: Number(m[3]),
        },
      });
    }

    if (rows.length !== 23) {
      throw new Error(`pc-83k: expected 23 rows in Table 2, got ${rows.length}`);
    }
    return rows;
  },
};

export default board;
