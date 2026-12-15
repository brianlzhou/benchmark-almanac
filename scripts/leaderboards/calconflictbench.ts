import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1547.pdf';

function mapModel(raw: string): string {
  if (/^Qwen3-30B$/i.test(raw)) return 'Qwen3-30B (variant unspecified)';
  if (/^Qwen3-30B-Think$/i.test(raw)) return 'Qwen3-30B-Think (version unspecified)';
  if (/^LLaMA-3\.1-8B$/i.test(raw)) return 'Llama-3.1-8B-Instruct';
  return guardSnapshot(raw);
}

const board: Leaderboard = {
  benchmark: 'calconflictbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1547/',
  feed: FEED,
  terms: 'Table 1 from the CalConflictBench ACL 2026 paper (2026.acl-long.1547, ACL Anthology, CC BY 4.0).',
  headline: 'Full-year (N=104 rounds) Average Error Rate (%, lower is better) from Table 1 (W=20, M=5), scaled from 0 to 1, with earlier round checkpoints in parts and N=104 ORD and Error Reduction Rate in stats.',
  parts: {
    n1: { name: 'Round 1 Error Rate', group: 'Horizon' },
    n25: { name: 'Round 25 Error Rate', group: 'Horizon' },
    n50: { name: 'Round 50 Error Rate', group: 'Horizon' },
    n75: { name: 'Round 75 Error Rate', group: 'Horizon' },
  },
  stats: {
    ord104: { name: 'Optimal Rank Distance (N=104)', unit: 'score', better: 'higher' },
    errReduction: { name: 'Error Reduction Rate', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Base Models\s*\n/, /Agentic Rollouts/i, 5000);
    const parsed = parsePdfRows(sec, { minNums: 11, maxNums: 11 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const [e1, e25, e50, e75, e104, _o1, _o25, _o50, _o75, o104, errRed] = r.nums;
      rows.push({
        model: mapModel(r.label),
        score: round(e104 * 100, 1),
        metrics: {
          n1: round(e1 * 100, 1),
          n25: round(e25 * 100, 1),
          n50: round(e50 * 100, 1),
          n75: round(e75 * 100, 1),
          ord104: round(o104, 2),
          errReduction: round(errRed, 3),
        },
      });
    }
    if (rows.length !== 11) throw new Error(`calconflictbench: expected 11 base-model rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
