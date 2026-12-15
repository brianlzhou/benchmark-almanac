import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const MODEL_MAP: Record<string, string> = {
  Grok4: 'grok-4-0709',
  'Gemini 3.5f': 'gemini-3.5-flash',
  'Opus 4.6': 'claude-opus-4-6',
  DeepSeek4Pro: 'deepseek-v4-pro',
  'Gemini 3.1': 'gemini-3.1-pro-preview',
  'Gemini 3': 'gemini-3-pro-preview',
  'Grok4.1f': 'grok-4-1-fast-reasoning',
  'Grok4.3': 'grok-4.3',
  DSR: 'DeepSeek-Reasoner (snapshot unspecified)',
  'Opus 4.5': 'Claude Opus 4.5',
  Hermes4: 'Hermes 4',
};

const board: Leaderboard = {
  benchmark: 'induction-fol',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/batzoglou26a.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/batzoglou26a/batzoglou26a.pdf',
  terms: 'Table 1 from the INDUCTION paper in ICML 2026 (PMLR v306).',
  headline: 'FullObs v1 exact-match accuracy (Acc all) on finite-structure concept synthesis in first-order logic.',
  stats: {
    fullObsBudget: { name: 'FullObs Acc@gold+25', unit: '%' },
    ciAcc: { name: 'Contrastive Induction Accuracy', unit: '%' },
    ecAcc: { name: 'Existential Completion Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 1\.\s*Across-task v1 summary/, /Table 2\.\s*Symbolic baselines/, 8000);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    return parsed.map((r) => ({
      model: MODEL_MAP[r.label] ?? guardSnapshot(r.label),
      score: r.nums[0],
      metrics: {
        fullObsBudget: r.nums[1],
        ciAcc: r.nums[4],
        ecAcc: r.nums[8],
      },
    }));
  },
};

export default board;
