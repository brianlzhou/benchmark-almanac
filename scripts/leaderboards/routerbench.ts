import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2403.12031';
const PARTS: [string, string, number][] = [
  ['mmlu', 'MMLU', 1],
  ['mtBench', 'MT-Bench', 3],
  ['mbpp', 'MBPP', 5],
  ['hellaswag', 'HellaSwag', 7],
  ['winogrande', 'WinoGrande', 9],
  ['gsm8k', 'GSM8K', 11],
  ['arc', 'ARC', 13],
];

function cleanModel(raw: string): string {
  const s = raw.trim();
  if (/^GPT-4$/i.test(s)) return 'GPT-4 (snapshot unspecified)';
  if (/^GPT-3\.5$/i.test(s)) return 'GPT-3.5 (snapshot unspecified)';
  if (/^Mistral 7B$/i.test(s)) return 'Mistral-7B (version unspecified)';
  return s;
}

export default {
  benchmark: 'routerbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 1 of arXiv:2403.12031 (Hu et al., Martian, 2024).',
  headline: 'Plain unweighted mean normalized performance score (0 to 1) across all seven RouterBench datasets from Table 1 of arXiv:2403.12031.',
  aliases: {
    'Mixtral 8x7B': 'mixtral-8x7b-instruct-v0-1',
    'Code Llama 34B': 'codellama-34b-instruct',
    'Yi 34B': 'yi-34b-chat',
    'Claude V2': 'claude-2',
    'Claude Instant V1': 'claude-instant',
  },
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  stats: Object.fromEntries(PARTS.map(([k, label]) => [k + 'Cost', {
    name: label + ' total cost', unit: 'usd', better: 'lower' as const,
    note: 'Table 1 reports the total inference cost for this dataset in dollars.',
  }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => g.length >= 13 && /^Method$/i.test(g[0]?.[0] ?? '') && /MT-Bench/i.test(g[0]?.[3] ?? '') && /ARC/i.test(g[0]?.[13] ?? ''),
    );
    if (!t) throw new Error('routerbench: Table 1 not found');
    const rows: LeaderboardRow[] = [];
    if (PARTS.some(([, label, col]) => t[0][col].toLowerCase() !== label.toLowerCase() ||
      t[1][col + 1] !== 'Cost\\downarrow')) throw new Error('Unexpected RouterBench cost columns');
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /^Oracle$/i.test(raw)) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = num(r[col]);
        if (v !== undefined) {
          vals.push(v);
          metrics[k] = v;
          if (!/^\d+\.\d+$/.test(r[col + 1])) throw new Error('Non-numeric dataset cost for ' + raw);
          metrics[k + 'Cost'] = Number(r[col + 1]);
        }
      }
      if (vals.length !== 7) continue;
      const mean = Math.round((vals.reduce((a, b) => a + b, 0) / 7) * 1000) / 1000;
      rows.push({ model: cleanModel(raw), score: mean, metrics });
    }
    if (rows.length !== 11) throw new Error(`routerbench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
