import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.1261.pdf';

const MODEL_MAP: Record<string, string> = {
  'Qwen3-32b': 'Qwen3-32B',
  'Gemini 2.5 pro': 'Gemini 2.5 Pro',
};

const board: Leaderboard = {
  benchmark: 'jfta-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.1261/',
  feed: FEED,
  terms: 'Table 2 from the JFTA-Bench Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Total diagnosis correctness (%) across Levels 1 to 3 on JFTA-Bench (Table 2), with per-level correctness in parts and error action rates and average turns in stats.',
  parts: {
    level1: { name: 'Level 1 Correctness', unit: '%' },
    level2: { name: 'Level 2 Correctness', unit: '%' },
    level3: { name: 'Level 3 Correctness', unit: '%' },
  },
  stats: {
    pathError: { name: 'Path Error Rate', unit: '%', better: 'lower' },
    planError: { name: 'Plan Error Rate', unit: '%', better: 'lower' },
    solutionError: { name: 'Solution Error Rate', unit: '%', better: 'lower' },
    graphError: { name: 'Graph Error Rate', unit: '%', better: 'lower' },
    avgTurns: { name: 'Average Turns', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Error Action\(%\)\s+Correct\(%\)/, /Table 2:\s*Performance Summary/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*([A-Za-z][A-Za-z0-9.\- ]{2,22}?)\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s*$/,
      );
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      const v = m.slice(2, 11).map(Number);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: v[7],
        metrics: {
          level1: v[4],
          level2: v[5],
          level3: v[6],
          pathError: v[0],
          planError: v[1],
          solutionError: v[2],
          graphError: v[3],
          avgTurns: v[8],
        },
      });
    }
    if (rows.length < 5) throw new Error(`JFTA-Bench Table 2 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
