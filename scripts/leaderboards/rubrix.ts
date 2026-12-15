import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText, guardSnapshot, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1774.pdf';

// Section 3.2 explicitly specifies the six models corresponding to Table 2's short labels.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o-mini': guardSnapshot('GPT-4o-mini'),
  Claude: 'Claude Sonnet 4',
  Qwen: 'Qwen3-4B',
  'Phi-3': 'Phi-3-mini (context variant unspecified)',
  Medichat: 'Medichat-Llama3-8B',
  Medalpaca: 'MedAlpaca-7B',
};

interface SplitScores {
  initial: number;
  turn1: number;
  turn2: number;
}

const board: Leaderboard = {
  benchmark: 'rubrix',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1774/',
  feed: FEED,
  terms: 'Table 2 from the RubRIX Findings of ACL 2026 paper (2026.findings-acl.1774, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean Initial RubRIX risk index (0 to 1, lower is better) across the ADRD-Caregiver and General-Caregiver datasets from Table 2, with RubRIX-refined Turn 1 and Turn 2 scores in stats.',
  parts: {
    adrd: { name: 'ADRD-Caregiver', group: 'Dataset' },
    general: { name: 'General-Caregiver', group: 'Dataset' },
  },
  stats: {
    turn1Adrd: { name: 'Turn 1 Refined (ADRD-Caregiver)', unit: 'score', better: 'lower' },
    turn1General: { name: 'Turn 1 Refined (General-Caregiver)', unit: 'score', better: 'lower' },
    turn2Adrd: { name: 'Turn 2 Refined (ADRD-Caregiver)', unit: 'score', better: 'lower' },
    turn2General: { name: 'Turn 2 Refined (General-Caregiver)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /ADRD-Caregiver Dataset\s*\(N=10,321\)/, /Table 2:\s*RubRIX across dialogue turns/i, 6000);
    const adrd = new Map<string, SplitScores>();
    const general = new Map<string, SplitScores>();
    let target = adrd;
    const numRe = /[-+]?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][-+]?\d+)?/g;
    for (const line of sec.split(/\r?\n/)) {
      if (/General-Caregiver Dataset/i.test(line)) {
        target = general;
        continue;
      }
      const m = line.match(/^\s*(GPT-4o-mini|Claude|Qwen|Phi-3|Medichat|Medalpaca)\s+(.+)$/);
      if (!m) continue;
      const nums = [...m[2].matchAll(numRe)].map((x) => Number(x[0]));
      // Columns: Initial, Turn 1, Diff %, t-stat, Cohen's d, Turn 2, Diff %, t-stat, Cohen's d
      if (nums.length < 6) continue;
      target.set(m[1], { initial: nums[0], turn1: nums[1], turn2: nums[5] });
    }
    const rows: LeaderboardRow[] = [];
    for (const key of Object.keys(MODEL_MAP)) {
      const a = adrd.get(key);
      const g = general.get(key);
      if (!a || !g) throw new Error(`rubrix: missing split scores for ${key}`);
      rows.push({
        model: MODEL_MAP[key],
        score: round((a.initial + g.initial) / 2, 4),
        metrics: {
          adrd: round(a.initial, 4),
          general: round(g.initial, 4),
          turn1Adrd: round(a.turn1, 4),
          turn1General: round(g.turn1, 4),
          turn2Adrd: round(a.turn2, 4),
          turn2General: round(g.turn2, 4),
        },
      });
    }
    if (rows.length !== 6) throw new Error(`rubrix: expected 6 rows from Table 2, got ${rows.length}`);
    return rows;
  },
};

export default board;
