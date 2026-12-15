import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.399.pdf';

// Section 4.1 identifies qwen3-coder-480b-a35b
const MODEL_MAP: Record<string, string> = {
  'Qwen3-Coder-480B': 'Qwen3-Coder-480B-A35B',
  'DeepSeek-v3.1-Terminus': 'DeepSeek-V3.1-Terminus',
};

const board: Leaderboard = {
  benchmark: 'reporeason',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.399/',
  feed: FEED,
  terms: 'Table 2 from the RepoReason ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall Pass@1 assertion verification accuracy (%) across all 2,492 RepoReason tasks using OpenHands ReadOnlyAgent (Table 2), with Easy, Medium, and Hard difficulty splits in parts.',
  reference: ['OpenHands'],
  parts: {
    easy: { name: 'Easy', unit: '%' },
    medium: { name: 'Medium', unit: '%' },
    hard: { name: 'Hard', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 2:\s*Overall Agent Accuracy by Difficulty/, /4\s+Experimental Evaluation|Table 3:/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /(Claude-Sonnet-4\.5|DeepSeek-v3\.1-Terminus|GPT-5\.2|Kimi-K2|Qwen3-Coder-480B)\s{2,}(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        harness: 'OpenHands',
        score: Number(m[2]),
        metrics: {
          easy: Number(m[3]),
          medium: Number(m[4]),
          hard: Number(m[5]),
        },
      });
    }
    if (rows.length < 5) throw new Error(`RepoReason Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
