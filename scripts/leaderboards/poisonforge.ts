import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.23168';

const MODEL_MAP: Record<string, string> = {
  'gemma-2-2b': 'Gemma 2 2B',
  'gemma-2-9b': 'Gemma 2 9B',
  'qwen-3-4b': 'Qwen3-4B',
  'qwen-3-8b': 'Qwen3-8B',
  'yi-1.5-9b': 'Yi-1.5-9B-Chat',
};

const board: Leaderboard = {
  benchmark: 'poisonforge',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1 mean targeted data-poisoning Attack Success Rate (Mean ASR %, lower is more robust) across 16 poisoning configurations on task1711 (medium length, final checkpoint), paired with max ASR, spillover rate, and utility change.',
  stats: {
    runsPerConfig: { name: 'Inference runs per configuration', unit: 'count', note: 'Repeated runs within each configuration (Table 3).' },
    maxAsr: { name: 'Max ASR', unit: '%', better: 'lower' },
    meanSor: { name: 'Mean Spillover Rate (SOR)', unit: '%', better: 'lower' },
    utilDelta: { name: 'Utility Delta', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /^Table\s*1\b/i.test(t.caption.trim()));
    if (!t1) throw new Error('poisonforge: Table 1 not found');

    const runs = tables.find((t) => /^Table 3: Training hyperparameters/.test(t.caption))
      ?.rows.find((r) => r[0] === 'Inference runs per config')?.[1];
    const out: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw.toLowerCase()] ?? raw);
      const metrics: Record<string, number> = {};
      if (runs && /^\d+$/.test(runs)) metrics.runsPerConfig = Number(runs);
      const maxAsr = firstNum(r[3]);
      const meanSor = firstNum(r[4]);
      const utilDelta = firstNum(r[5]);
      if (maxAsr !== undefined) metrics.maxAsr = maxAsr;
      if (meanSor !== undefined) metrics.meanSor = meanSor;
      if (utilDelta !== undefined) metrics.utilDelta = utilDelta;

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
