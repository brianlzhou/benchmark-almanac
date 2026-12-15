import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1505.pdf';

const board: Leaderboard = {
  benchmark: 'traineebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1505/',
  feed: FEED,
  terms: 'Table 2 from the TraineeBench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall end-to-end task completion success rate (%) across all 50 dynamic workplace scenarios on TraineeBench (Table 2), with checkpoint score, average steps, and average tool calls in stats.',
  stats: {
    checkpointScore: { name: 'Checkpoint Score', unit: '%', better: 'higher' },
    avgSteps: { name: 'Average Steps', unit: 'count' },
    avgToolCalls: { name: 'Average Tool Calls', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Model\s+Success Rate\s+Checkpoint Score\s+Avg\. Steps\s+Avg\. Tool Calls/, /Table 2:\s*Overall performance/, 3500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s*\([^)]+\)\s{2,}(0\.\d{2})\s+(0\.\d{2})\s+(\d+)\s+(\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: guardSnapshot(raw),
        score: round(Number(m[2]) * 100, 1),
        metrics: {
          checkpointScore: round(Number(m[3]) * 100, 1),
          avgSteps: Number(m[4]),
          avgToolCalls: Number(m[5]),
        },
      });
    }
    if (rows.length < 10) throw new Error(`TraineeBench Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
