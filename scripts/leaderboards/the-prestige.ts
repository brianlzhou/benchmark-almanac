// The Prestige evaluates cognitive visual reasoning over 180 magic-performance videos (2,177 open-ended questions) graded by human evaluators.
// Table 2 reports human-graded overall and per-question-type accuracies (%) for 14 multimodal models (skipping Human baseline), joined with Table 4 machine-graded overall accuracy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2610.38103';

function cleanName(raw: string): { model: string; params?: number } {
  const s = raw.replace(/\[\s*\d+\s*\]/g, '').replace(/\s+/g, ' ').trim();
  const m = s.match(/^(.+?)\s+(UKN|NA|(?:\d+(?:\.\d+)?)(?:[TB]|A\d+B|TA\d+B))$/);
  if (!m) return { model: s };
  const base = m[1].trim();
  const size = m[2];
  if (size === 'UKN' || size === 'NA') return { model: base };
  const paramMatch = size.match(/^(\d+(?:\.\d+)?)(B|T|A\d+B|TA\d+B)$/);
  let params: number | undefined;
  if (paramMatch) {
    params = Number(paramMatch[1]) * (paramMatch[2].startsWith('T') ? 1000 : 1);
  }
  const hasSize = /\b\d+(?:\.\d+)?[bB]\b/.test(base) || /35A3B|1\.1T/i.test(base);
  const model = hasSize ? base : `${base}-${size}`;
  return { model, ...(params !== undefined ? { params } : {}) };
}

const board: Leaderboard = {
  benchmark: 'the-prestige',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.38103',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2610.38103 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen3VL-Thinking-8B': 'qwen3-vl-8b-thinking',
    'MiMo-VL-SFT-2508-7B': 'mimo-vl-7b-sft-2508',
    'Kimi-K2.6-1.1TA32B': 'kimi-k2-6',
  },
  parts: {
    ir: { name: 'Information Retrieval (IR)', unit: '%', better: 'higher' },
    cr: { name: 'Causal Reasoning (CR)', unit: '%', better: 'higher' },
    pr: { name: 'Predictive Reasoning (PR)', unit: '%', better: 'higher' },
    aqFi: { name: 'Anomaly Questioning, First Impression (AQ.FI)', unit: '%', better: 'higher' },
    aqFs: { name: 'Anomaly Questioning, Full Sequence (AQ.FS)', unit: '%', better: 'higher' },
    ts: { name: 'Temporal Sequencing (TS)', unit: '%', better: 'higher' },
  },
  stats: {
    machineOverall: { name: 'Machine-graded overall accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const matching = ts.filter((g) => g[0]?.[1] === 'IR' && g[0]?.[2] === 'CR' && g[0]?.[7] === 'Overall');
    if (matching.length < 2) throw new Error('The Prestige Tables 2 and 4 not found');

    const tHuman = matching.find((g) => g.some((r) => /Human baseline/i.test(r[0] ?? '')));
    const tMachine = matching.find((g) => g !== tHuman && g.some((r) => /Gemini3\.1-Pro/.test(r[0] ?? '')));
    if (!tHuman) throw new Error('The Prestige Table 2 (human evaluation) not found');

    const machineMap = new Map<string, number>();
    if (tMachine) {
      for (const r of tMachine.slice(1)) {
        const score = num(r[7]);
        if (score === undefined) continue;
        const { model } = cleanName(r[0] ?? '');
        if (model) machineMap.set(model, score);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tHuman.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /Human baseline|Open-source models|Proprietary models/i.test(raw)) continue;
      const score = num(r[7]);
      if (score === undefined) continue;
      const { model, params } = cleanName(raw);
      const metrics: Record<string, number> = {};
      const keys = ['ir', 'cr', 'pr', 'aqFi', 'aqFs', 'ts'];
      keys.forEach((k, idx) => {
        const v = num(r[idx + 1]);
        if (v !== undefined) metrics[k] = v;
      });
      const mScore = machineMap.get(model);
      if (mScore !== undefined) metrics.machineOverall = mScore;
      rows.push({
        model,
        ...(params !== undefined ? { params } : {}),
        score,
        metrics,
      });
    }
    return checked(rows, 14);
  },
};

export default board;
