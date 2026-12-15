// LLMThinkBench: official leaderboard data from ctrl-gaurav/LLMThinkBench website source (Apache-2.0).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://ctrl-gaurav.github.io/LLMThinkBench/';
const FEED = 'https://raw.githubusercontent.com/ctrl-gaurav/LLMThinkBench/main/website/src/data/modelData.js';

interface LtbEntry {
  model: string;
  params?: string;
  quantization?: string;
  accuracy?: number;
  instruction?: number;
  tokens?: number;
  efficiency?: number;
  overthinking?: number;
}

const board: Leaderboard = {
  benchmark: 'llmthinkbench',
  url: URL,
  feed: FEED,
  terms: 'Public leaderboard data published by the LLMThinkBench authors under the Apache-2.0 license.',
  aliases: {
    'gemini-2.5-flash-lite-preview-06-17': 'gemini-2-5-flash-lite-jun-2025',
  },
  stats: {
    o_score: { name: 'O-Score', unit: 'score', better: 'higher' },
    instruction: { name: 'Instruction following', unit: '%', better: 'higher' },
    verbose_ratio: { name: 'Verbose ratio', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const src = await fetchText(FEED);
    const idx = src.indexOf('[');
    if (idx < 0) throw new Error('LLMThinkBench: modelData array not found');
    const items = jsLiteral<LtbEntry[]>(src, idx);
    if (!Array.isArray(items) || !items.length) throw new Error('LLMThinkBench: empty modelData');

    const rows: LeaderboardRow[] = [];
    for (const it of items) {
      if (!it.model || typeof it.accuracy !== 'number') continue;
      const quant = it.quantization && /^(?:fp8|awq|gptq|int[48]|gguf)/i.test(it.quantization) ? it.quantization : undefined;
      const base = quant && !/gptq|awq|fp8|int[48]|gguf/i.test(it.model) ? `${it.model} (${quant})` : it.model;
      const pm = it.params?.match(/(\d+(?:\.\d+)?)\s*B/i);
      const params = pm ? Number(pm[1]) : undefined;
      const metrics: Record<string, number> = {};
      if (typeof it.efficiency === 'number') metrics.o_score = it.efficiency;
      if (typeof it.instruction === 'number') metrics.instruction = it.instruction;
      if (typeof it.overthinking === 'number') metrics.verbose_ratio = it.overthinking;
      rows.push({
        model: guardSnapshot(base),
        ...(params !== undefined ? { params } : {}),
        ...(typeof it.tokens === 'number' && it.tokens > 0 ? { tokens: it.tokens } : {}),
        score: it.accuracy,
        metrics,
      });
    }
    if (!rows.length) throw new Error('LLMThinkBench: no valid rows');
    return rows;
  },
};

export default board;
