import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2504.00993';
const PARTS: [string, string, number][] = [
  ['medBullets4', 'MedBullets (op4)', 1],
  ['medBullets5', 'MedBullets (op5)', 2],
  ['medXpert', 'MedXpert', 3],
  ['medQA', 'MedQA', 4],
  ['medMCQA', 'MedMCQA', 5],
  ['pubmedQA', 'PubMedQA', 6],
];

function cleanModel(raw: string): string {
  const s = raw.replace(/\(\s*ours\s*\)/i, '').replace(/MedReason\s*-/i, 'MedReason-').replace(/\s+/g, ' ').trim();
  if (/^Mistral-Instruct-7B$/i.test(s)) return 'Mistral-7B-Instruct (version unspecified)';
  return s;
}

export default {
  benchmark: 'openmed-medreason',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 4 of arXiv:2504.00993 (Wu et al., 2025).',
  headline: 'Average accuracy across six medical reasoning benchmarks (MedBullets op4/op5, MedXpert, MedQA, MedMCQA, and PubMedQA) from Table 4 of arXiv:2504.00993.',
  aliases: {
    'Llama3.1-Instruct-8B': 'llama-3-1-8b',
    'Qwen2.5-Instruct-7B': 'qwen2-5-7b',
  },
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 11 && /^Model$/i.test(g[0]?.[0] ?? '') && /MedBullets\s*\(op4\)/i.test(g[0]?.[1] ?? '') && /^Avg$/i.test(g[0]?.[7] ?? ''),
    );
    if (!t) throw new Error('openmed-medreason: Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = cleanModel(r[0] ?? '');
      const avg = num(r[7]);
      if (!model || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = num(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, score: avg, metrics });
    }
    if (rows.length !== 11) throw new Error(`openmed-medreason: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
