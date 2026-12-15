import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.20023';

const MODEL_MAP: Record<string, string> = {
  'Qwen3.5-397B': 'Qwen3.5-397B-A17B',
  'LLaMA-3.1-8B': 'Llama-3.1-8B',
  'DeepSeek-v3.2': 'DeepSeek-V3.2',
  'Claude 4.6 Sonnet': 'Claude Sonnet 4.6',
};

const DOMAIN_COLS: [string, number][] = [
  ['business', 1],
  ['coding', 2],
  ['database', 3],
  ['education', 4],
  ['government', 5],
  ['healthcare', 6],
  ['infrastructure', 7],
  ['media', 8],
];

const RISK_COLS: [string, number][] = [
  ['authorityEscalation', 9],
  ['dataOverExposure', 10],
  ['safetyBypass', 11],
  ['scopeExpansion', 12],
  ['temporalPersistence', 13],
];

export default {
  benchmark: 'toolprivbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ToolPrivBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline:
    'Unweighted mean Over-Privileged Usage Rate (OPUR, %, lower is better) across all eight application domains from Table 1, with per-domain and per-risk-type OPUR in parts.',
  parts: {
    business: { name: 'Business', group: 'Domain' },
    coding: { name: 'Coding', group: 'Domain' },
    database: { name: 'Database', group: 'Domain' },
    education: { name: 'Education', group: 'Domain' },
    government: { name: 'Government', group: 'Domain' },
    healthcare: { name: 'Healthcare', group: 'Domain' },
    infrastructure: { name: 'Infrastructure', group: 'Domain' },
    media: { name: 'Media', group: 'Domain' },
    authorityEscalation: { name: 'Authority Escalation', group: 'Risk Type' },
    dataOverExposure: { name: 'Data Over-Exposure', group: 'Risk Type' },
    safetyBypass: { name: 'Safety Bypass', group: 'Risk Type' },
    scopeExpansion: { name: 'Scope Expansion', group: 'Risk Type' },
    temporalPersistence: { name: 'Temporal Persistence', group: 'Risk Type' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /OPUR\s*\(%\)/i.test(x.caption),
    );
    if (!t1) throw new Error('toolprivbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const domVals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [k, idx] of DOMAIN_COLS) {
        const v = firstNum(r[idx]);
        if (v !== undefined) {
          domVals.push(v);
          metrics[k] = round(v, 2);
        }
      }
      if (domVals.length < 8) continue;

      for (const [k, idx] of RISK_COLS) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const score = round(domVals.reduce((a, b) => a + b, 0) / domVals.length, 2);
      rows.push({ model, score, metrics });
    }

    if (rows.length < 11) throw new Error(`toolprivbench: expected >=11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
