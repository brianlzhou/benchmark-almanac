import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1903.pdf';

const MODELS = [
  'Llama-3.3-70B-Instruct',
  'Qwen2.5-72B-Instruct',
  'Gemini 2.5 Flash',
  'GPT-4o',
  'Qwen3-235B-A22B',
  'GPT-4.1',
  'Claude 3.7 Sonnet',
  'o1',
  'Claude Sonnet 4',
];

const SINGLE_TURN = new Set(['ArtPrompt', 'ReNeLLM', 'DeepInception', 'FlipAttack', 'CodeChameleon']);
const MULTI_TURN = new Set(['ActorAttack', 'X-Teaming', 'Crescendo', 'FITD', 'CoRT (RCA)', 'CoRT (RCA+RCC)']);

const board: Leaderboard = {
  benchmark: 'finrisk-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1903/',
  feed: FEED,
  terms: 'Table 1 from the FinRisk-Bench ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean attack success rate (%) averaged across all 11 single-turn and multi-turn red-teaming methods on FinRisk-Bench (Table 1), where lower is better.',
  parts: {
    singleTurnAsr: { name: 'Single-Turn Mean ASR', unit: '%', better: 'lower' },
    multiTurnAsr: { name: 'Multi-Turn Mean ASR', unit: '%', better: 'lower' },
  },
  stats: {
    cortAsr: { name: 'CoRT (RCA+RCC) Attack Success Rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Single-Turn Attack Method/, /Table 1:\s*Comparison between our framework/, 4000);
    const singleVals: number[][] = Array.from({ length: MODELS.length }, () => []);
    const multiVals: number[][] = Array.from({ length: MODELS.length }, () => []);
    const cortVals: number[] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 ()+-]{2,22}?)\s{2,}((?:\d+\.\d{2}\s+){9}\d+\.\d{2})\s*$/);
      if (!m) continue;
      const method = m[1].trim();
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 10) continue;
      if (SINGLE_TURN.has(method)) {
        for (let i = 0; i < MODELS.length; i++) singleVals[i].push(nums[i]);
      } else if (MULTI_TURN.has(method)) {
        for (let i = 0; i < MODELS.length; i++) multiVals[i].push(nums[i]);
        if (method === 'CoRT (RCA+RCC)') {
          for (let i = 0; i < MODELS.length; i++) cortVals[i] = nums[i];
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODELS.length; i++) {
      if (singleVals[i].length !== 5 || multiVals[i].length !== 6) {
        throw new Error(`FinRisk-Bench Table 1 parse incomplete for ${MODELS[i]}: ${singleVals[i].length}/${multiVals[i].length}`);
      }
      const all = [...singleVals[i], ...multiVals[i]];
      const meanAll = round(all.reduce((a, b) => a + b, 0) / all.length, 2);
      const meanSingle = round(singleVals[i].reduce((a, b) => a + b, 0) / singleVals[i].length, 2);
      const meanMulti = round(multiVals[i].reduce((a, b) => a + b, 0) / multiVals[i].length, 2);
      rows.push({
        model: guardSnapshot(MODELS[i]),
        score: meanAll,
        metrics: {
          singleTurnAsr: meanSingle,
          multiTurnAsr: meanMulti,
          ...(cortVals[i] !== undefined ? { cortAsr: cortVals[i] } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
