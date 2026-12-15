// BeyondBench: official leaderboard data from ctrl-gaurav/BeyondBench website source (Apache-2.0).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://ctrl-gaurav.github.io/BeyondBench/';
const FEED = 'https://raw.githubusercontent.com/ctrl-gaurav/BeyondBench/main/main_website/src/data/modelData.js';

interface BeyondEntry {
  model: string;
  params?: string;
  quantization?: string;
  accuracy?: number;
  instruction?: number;
  tokens?: number;
  efficiency?: number;
  overthinking?: number;
  easy_acc?: number;
  medium_acc?: number;
  hard_acc?: number;
}

const board: Leaderboard = {
  benchmark: 'beyondbench',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard data published by the BeyondBench authors under the Apache-2.0 license.',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty' },
    medium: { name: 'Medium', group: 'Difficulty' },
    hard: { name: 'Hard', group: 'Difficulty' },
  },
  stats: {
    instruction: { name: 'Instruction following', unit: '%', better: 'higher' },
    efficiency: { name: 'Efficiency score', unit: 'score', better: 'higher' },
    overthinking: { name: 'Overthinking score', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const src = await fetchText(FEED);
    const idx = src.indexOf('[');
    if (idx < 0) throw new Error('BeyondBench: modelData array not found');
    const items = jsLiteral<BeyondEntry[]>(src, idx);
    if (!Array.isArray(items) || !items.length) throw new Error('BeyondBench: empty modelData');

    const rows: LeaderboardRow[] = [];
    for (const it of items) {
      if (!it.model || typeof it.accuracy !== 'number') continue;
      const quant = it.quantization && /^(?:fp8|awq|gptq|int[48]|gguf)/i.test(it.quantization) ? it.quantization : undefined;
      // Keep quantized checkpoints distinct from unquantized stock models when not already in the model name.
      const base = quant && !/gptq|awq|fp8|int[48]|gguf/i.test(it.model) ? `${it.model} (${quant})` : it.model;
      const pm = it.params?.match(/(\d+(?:\.\d+)?)\s*B/i);
      const params = pm ? Number(pm[1]) : undefined;
      const metrics: Record<string, number> = {};
      if (typeof it.easy_acc === 'number') metrics.easy = it.easy_acc;
      if (typeof it.medium_acc === 'number') metrics.medium = it.medium_acc;
      if (typeof it.hard_acc === 'number') metrics.hard = it.hard_acc;
      if (typeof it.instruction === 'number') metrics.instruction = it.instruction;
      if (typeof it.efficiency === 'number') metrics.efficiency = it.efficiency;
      if (typeof it.overthinking === 'number') metrics.overthinking = it.overthinking;
      rows.push({
        model: guardSnapshot(base),
        ...(params !== undefined ? { params } : {}),
        ...(typeof it.tokens === 'number' && it.tokens > 0 ? { tokens: it.tokens } : {}),
        score: it.accuracy,
        metrics,
      });
    }
    if (!rows.length) throw new Error('BeyondBench: no valid rows');
    return rows;
  },
};

export default board;
