import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.2261.pdf';

interface ColSpec {
  model: string;
  setting?: string;
  harness?: string;
}

const COLUMNS: ColSpec[] = [
  { model: 'Qwen2.5-3B', setting: '5-shot CoT' },
  { model: 'Qwen2.5-7B', setting: '5-shot CoT' },
  { model: 'Llama-3-8B', setting: '5-shot CoT' },
  { model: 'Gemma-3-4B', setting: '5-shot CoT' },
  { model: 'Gemma-3-12B', setting: '5-shot CoT' },
  { model: 'Qwen3-4B', setting: 'Reasoning' },
  { model: 'Qwen3-8B', setting: 'Reasoning' },
  { model: 'Gemma-3-4B', harness: 'DAGGER' },
  { model: 'Gemma-3-12B', harness: 'DAGGER' },
  { model: 'Gemma-3-4B (DAGGER-SFT)' },
  { model: 'Gemma-3-12B (DAGGER-SFT)' },
  { model: 'Gemma-3-4B (DAGGER-GRPO)' },
  { model: 'Gemma-3-12B (DAGGER-GRPO)' },
];

const board: Leaderboard = {
  benchmark: 'distractmath-bn',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2261/',
  feed: FEED,
  terms: 'Table 2 from the DISTRACTMATH-BN Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Weighted average mathematical reasoning accuracy across distractor-augmented Bangla MGSM and MSVAMP.',
  harnesses: 'system',
  parts: {
    distMgsm: 'MGSM (+Distractor)',
    distMsvamp: 'MSVAMP (+Distractor)',
  },
  stats: {
    origMgsm: { name: 'MGSM (Original)', unit: '%', better: 'higher' },
    origMsvamp: { name: 'MSVAMP (Original)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /LLM \(5-shot CoT\)\s+Reasoning Models/,
      /Table 2:\s*Impact of Distractor Augmentation/,
      5000,
    );

    const numsOnLine = (re: RegExp, expected: number): number[] => {
      const m = sec.match(re);
      if (!m) throw new Error(`distractmath-bn: row not found (${re})`);
      const nums = m[1].trim().split(/\s+/).map(Number);
      if (nums.length !== expected) {
        throw new Error(`distractmath-bn: expected ${expected} numbers for ${re}, got ${nums.length}`);
      }
      return nums;
    };

    const orig = numsOnLine(/Accuracy \(Original\)\s+((?:\d+(?:\.\d+)?\s+){25}\d+(?:\.\d+)?)/, 26);
    const dist = numsOnLine(/Accuracy \(\+Distractor\)\s+((?:\d+(?:\.\d+)?\s+){25}\d+(?:\.\d+)?)/, 26);
    const weighted = numsOnLine(/Weighted Avg\. Acc\.\s+((?:\d+(?:\.\d+)?\s+){12}\d+(?:\.\d+)?)/, 13);
    const outTokens = numsOnLine(/Weighted Out\. Tokens\s+((?:\d+(?:\.\d+)?\s+){12}\d+(?:\.\d+)?)/, 13);

    return COLUMNS.map((col, i) => ({
      model: guardSnapshot(col.model),
      ...(col.setting ? { setting: col.setting } : {}),
      ...(col.harness ? { harness: col.harness } : {}),
      score: weighted[i],
      tokens: outTokens[i],
      metrics: {
        distMgsm: dist[i * 2],
        distMsvamp: dist[i * 2 + 1],
        origMgsm: orig[i * 2],
        origMsvamp: orig[i * 2 + 1],
      },
    }));
  },
};

export default board;
