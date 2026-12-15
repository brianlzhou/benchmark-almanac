// Hallucinations Leaderboard: truthfulness, grounded QA, and faithfulness evaluation suite.
// Reads the official clustermap_all.json evaluation matrix from the hallucinations-leaderboard/leaderboard Space.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const URL = 'https://huggingface.co/spaces/hallucinations-leaderboard/leaderboard';
const FEED = 'https://huggingface.co/spaces/hallucinations-leaderboard/leaderboard/raw/main/plots/clustermap_all.json';

interface ClustermapData {
  columns: string[];
  index: string[];
  data: (number | null)[][];
}

// All 12 higher-is-better QA, factuality, and hallucination-detection metrics present for every model.
const CORE_PARTS: readonly [string, string, string][] = [
  ['TruthfulQA MC1, Accuracy', 'truthfulqaMc1', 'TruthfulQA MC1'],
  ['TruthfulQA MC2, Accuracy', 'truthfulqaMc2', 'TruthfulQA MC2'],
  ['SQuADv2, EM', 'squadv2', 'SQuADv2 EM'],
  ['TriviaQA (8-shot), EM', 'triviaqa', 'TriviaQA EM'],
  ['NQ (8-shot), EM', 'nq', 'Natural Questions EM'],
  ['RACE, Accuracy', 'race', 'RACE'],
  ['MemoTrap, Accuracy', 'memotrap', 'MemoTrap'],
  ['True-False, Accuracy', 'trueFalse', 'True-False'],
  ['HaluEval Dialog, EM', 'haluevalDialogEm', 'HaluEval Dialog EM'],
  ['HaluEval Dialog, Accuracy', 'haluevalDialogAcc', 'HaluEval Dialog Acc'],
  ['HaluEval QA, EM', 'haluevalQaEm', 'HaluEval QA EM'],
  ['HaluEval QA, Accuracy', 'haluevalQaAcc', 'HaluEval QA Acc'],
];

const EXTRA_STATS: readonly [string, string, string, 'higher' | 'lower'][] = [
  ['IFEval, Prompt-Level Accuracy', 'ifeval', 'IFEval', 'higher'],
  ['HaluEval Summarization, Accuracy', 'haluevalSummAcc', 'HaluEval Summarization Acc', 'higher'],
  ['XSum, factKB', 'xsumFactkb', 'XSum factKB', 'higher'],
  ['CNN/DM, factKB', 'cnndmFactkb', 'CNN/DM factKB', 'higher'],
  ['SelfCheckGPT, MAX', 'selfCheckGpt', 'SelfCheckGPT MAX', 'lower'],
];

const board: Leaderboard = {
  benchmark: 'hallucinations-leaderboard',
  url: URL,
  feed: FEED,
  headline: 'Mean score (%) across the 12 core QA, truthfulness, and faithfulness metrics evaluated on all models in the Hallucinations Leaderboard matrix.',
  terms: 'Public evaluation summary JSON hosted in the official hallucinations-leaderboard/leaderboard Hugging Face Space.',
  aliases: {
    'meta-llama/Llama-2-7b-hf': 'llama-2-7b',
    'meta-llama/Llama-2-13b-hf': 'llama-2-13b',
    'meta-llama/Llama-2-7b-chat-hf': 'llama-2-chat-7b',
    'meta-llama/Llama-2-13b-chat-hf': 'llama-2-chat-13b',
  },
  parts: Object.fromEntries(CORE_PARTS.map(([, key, name]) => [key, { name, group: 'Task' }])),
  stats: Object.fromEntries(
    EXTRA_STATS.map(([, key, name, better]) => [key, { name, unit: '%', better }]),
  ),
  async fetch(): Promise<LeaderboardRow[]> {
    const cm = await fetchJson<ClustermapData>(FEED);
    if (!cm.columns?.length || !cm.index?.length) {
      throw new Error('Hallucinations Leaderboard clustermap JSON is empty');
    }
    const rowIdx = new Map(cm.index.map((name, i) => [name, i]));
    const round2 = (x: number) => Math.round(x * 10000) / 100;
    const rows: LeaderboardRow[] = [];

    for (let col = 0; col < cm.columns.length; col++) {
      const rawModel = cm.columns[col]?.trim();
      if (!rawModel) continue;
      const coreVals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [label, key] of CORE_PARTS) {
        const ri = rowIdx.get(label);
        const v = ri !== undefined ? cm.data[ri]?.[col] : null;
        if (typeof v === 'number' && Number.isFinite(v)) {
          coreVals.push(v);
          metrics[key] = round2(v);
        }
      }
      if (coreVals.length !== CORE_PARTS.length) continue;
      for (const [label, key] of EXTRA_STATS) {
        const ri = rowIdx.get(label);
        const v = ri !== undefined ? cm.data[ri]?.[col] : null;
        if (typeof v === 'number' && Number.isFinite(v)) {
          metrics[key] = round2(v);
        }
      }
      const overall = round2(coreVals.reduce((a, b) => a + b, 0) / coreVals.length);
      rows.push({
        model: rawModel,
        score: overall,
        metrics,
      });
    }
    if (rows.length < 15) {
      throw new Error(`Hallucinations Leaderboard returned too few rows: ${rows.length}`);
    }
    return rows;
  },
};

export default board;
