import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween, parsePdfRows } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-eacl.144.pdf';

// Table 2 confirms Qwen2.5-VL-7B/32B are Instruct variants and Operator is OpenAI Operator.
const MODEL_MAP: Record<string, string> = {
  Operator: 'OpenAI Operator',
  'Qwen2.5-VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'gui-grounding-sensitivity-benchmark',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-eacl.144/',
  feed: FEED,
  terms: 'Table 1 from the GUI Grounding Sensitivity Benchmark Findings of EACL 2026 paper (2026.findings-eacl.144, ACL Anthology, CC BY 4.0).',
  headline: 'Base-condition grounding accuracy (100 minus instruction out-of-box rate soob in %) from Table 1, with Local Crop, Window-in-Background, and Language accuracies in parts and smean, sworst, and soob in stats.',
  parts: {
    localCrop: { name: 'Local Crop Accuracy', group: 'Condition' },
    windowInBg: { name: 'Window-in-Background Accuracy', group: 'Condition' },
    language: { name: 'Language Variation Accuracy', group: 'Condition' },
  },
  stats: {
    smean: { name: 'Mean Distance Sensitivity (Base)', unit: 'score', better: 'lower' },
    sworst: { name: 'Worst Distance Sensitivity (Base)', unit: 'score', better: 'lower' },
    soob: { name: 'Instruction Out-of-Box Rate (Base)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Base\s+Local Crop\s+Window-in-Background\s+Language\s+SS-Pro/, /Table 1:\s*Main Results/i, 5000);
    const parsed = parsePdfRows(sec, { minNums: 13, maxNums: 13 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      const [bMean, bWorst, bOob, _lcMean, _lcWorst, lcOob, _wbMean, _wbWorst, wbOob, _lgMean, _lgWorst, lgOob] = r.nums;
      const model = MODEL_MAP[r.label] ?? guardSnapshot(r.label);
      rows.push({
        model,
        score: round(100 - bOob, 2),
        metrics: {
          localCrop: round(100 - lcOob, 2),
          windowInBg: round(100 - wbOob, 2),
          language: round(100 - lgOob, 2),
          smean: round(bMean, 4),
          sworst: round(bWorst, 4),
          soob: round(bOob, 2),
        },
      });
    }
    if (rows.length !== 12) throw new Error(`gui-grounding-sensitivity-benchmark: expected 12 rows from Table 1, got ${rows.length}`);
    return rows;
  },
};

export default board;
