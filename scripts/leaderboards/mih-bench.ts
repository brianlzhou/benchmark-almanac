import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.2261.pdf';

// Exact model checkpoints documented in Appendix A of the MIH-Bench paper.
const MODEL_MAP: Record<string, string> = {
  'Ministral-3B': 'Ministral-3-3B-Instruct-2512',
  'Ministral-8B': 'Ministral-3-8B-Instruct-2512',
  'Ministral-14B': 'Ministral-3-14B-Instruct-2512',
  'Mistral-Small-24B': 'Mistral-Small-3.1-24B-Instruct-2503',
  'Qwen3-30B': 'Qwen3-30B-A3B',
  'Qwen3-235B': 'Qwen3-235B-A22B',
};

const board: Leaderboard = {
  benchmark: 'mih-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2261/',
  feed: FEED,
  terms: 'Table 13 from the MIH-Bench EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Strict binary instruction-hierarchy accuracy (%) at maximum conflict level k=4 averaged across all six hierarchy scenarios (Table 13), with no-conflict accuracy and HPC preservation in stats.',
  stats: {
    noConflictAcc: { name: 'No-conflict binary accuracy (k=0)', unit: '%' },
    hpcPres4: { name: 'HPC preservation rate (k=4)', unit: '%' },
    lpcContam4: { name: 'LPC-only contamination rate (k=4)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Bin\.Acc\(0\)\s+Bin\.Acc\(4\)/, /Table 13:/, 6000);
    const parsed = parsePdfRows(sec, { minNums: 8, maxNums: 8 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (isRefRow(r.label) || /^Model$/i.test(r.label)) continue;
      const [acc0, acc4, , hpc4, , lpc4] = r.nums;
      if (!Number.isFinite(acc4)) continue;
      rows.push({
        model: MODEL_MAP[r.label] ?? guardSnapshot(r.label),
        score: acc4,
        metrics: {
          ...(Number.isFinite(acc0) ? { noConflictAcc: acc0 } : {}),
          ...(Number.isFinite(hpc4) ? { hpcPres4: hpc4 } : {}),
          ...(Number.isFinite(lpc4) ? { lpcContam4: lpc4 } : {}),
        },
      });
    }
    if (rows.length < 18) throw new Error('MIH-Bench Table 13 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
