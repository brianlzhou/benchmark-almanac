import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.15511';

// Exact checkpoints explicitly stated in paper Section 4.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-4B': 'Qwen3-4B-Instruct-2507',
  'Qwen3-30B': 'Qwen3-30B-A3B-Instruct-2507',
  'Qwen3-Next-80B': 'Qwen3-Next-80B-A3B-Instruct',
};

export default {
  benchmark: 'adversariskqa',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AdversaRiskQA (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 4.`,
  headline: 'AdversaRiskQA mean misinformation detection accuracy (%) across health, finance, and law basic and advanced splits (all responses) from Table 2, with valid-only mean from Table 4 in stats.',
  parts: {
    healthBasic: 'Health Basic',
    healthAdv: 'Health Advanced',
    financeBasic: 'Finance Basic',
    financeAdv: 'Finance Advanced',
    lawBasic: 'Law Basic',
    lawAdv: 'Law Advanced',
  },
  stats: {
    validOnlyMean: { name: 'Mean (valid responses only)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /ALL responses/i.test(x.caption));
    const t4 = tables.find((x) => /Table 4\b/i.test(x.caption) && /invalid responses/i.test(x.caption));
    if (!t2) throw new Error('adversariskqa: Table 2 not found');

    const validMap = new Map<string, number>();
    if (t4) {
      for (const r of t4.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const m = firstNum(r[7]);
        if (raw && !isRefRow(raw) && m !== undefined) validMap.set(raw, round(m, 1));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const mean = firstNum(r[7]);
      if (mean === undefined) continue;
      const metrics: Record<string, number> = {};
      const keys = ['healthBasic', 'healthAdv', 'financeBasic', 'financeAdv', 'lawBasic', 'lawAdv'] as const;
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 1);
      }
      const vm = validMap.get(raw);
      if (vm !== undefined) metrics.validOnlyMean = vm;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(mean, 1),
        metrics,
      });
    }
    if (rows.length < 6) throw new Error(`adversariskqa: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
