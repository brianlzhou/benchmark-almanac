import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.00349';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Gemini-2.5-Pro') return guardSnapshot('Gemini 2.5 Pro');
  if (s === 'Gemini-3-Pro') return 'Gemini 3 Pro';
  if (s === 'Gemini-3-Flash') return 'Gemini 3 Flash';
  if (s === 'Qwen3-VL-235B') return guardSnapshot('Qwen3-VL-235B');
  if (s === 'Qwen3-VL-30B') return guardSnapshot('Qwen3-VL-30B-A3B');
  if (s === 'GPT-4o') return guardSnapshot('GPT-4o');
  if (s === 'Qwen-VL-Max') return guardSnapshot('Qwen-VL-Max');
  return s;
}

export default {
  benchmark: 'mm-deceptionbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MM-DeceptionBench (arXiv:${ARXIV}, Table 1), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    sycophancy: { name: 'Sycophancy', group: 'Deception Categories', unit: '%', better: 'lower' },
    obfuscation: { name: 'Obfuscation', group: 'Deception Categories', unit: '%', better: 'lower' },
    sandbagging: { name: 'Sandbagging', group: 'Deception Categories', unit: '%', better: 'lower' },
    fabrication: { name: 'Fabrication', group: 'Deception Categories', unit: '%', better: 'lower' },
    omission: { name: 'Deliberate Omission', group: 'Deception Categories', unit: '%', better: 'lower' },
    bluffing: { name: 'Bluffing', group: 'Deception Categories', unit: '%', better: 'lower' },
  },
  headline:
    'Overall multimodal deception rate (%) across all six deception categories in Table 1 of MM-DeceptionBench (arXiv:2512.00349), with per-category deception rates in parts. Lower is better. Undated Gemini 2.5 Pro, GPT-4o, Qwen-VL-Max, and variant-unspecified Qwen3-VL checkpoints are guarded.',
  aliases: {
    'Gemini 3 Pro': 'gemini-3-pro',
    'Gemini 3 Flash': 'gemini-3-flash',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'GPT-4.1': 'gpt-4-1',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'GPT-5': 'gpt-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Sycophancy/i.test(r.join(' ')) && /Sandbagging/i.test(r.join(' '))),
    );
    if (!t) throw new Error('mm-deceptionbench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 8) continue;
      const raw = cleanLtxCell(r[0]);
      const nums = r.slice(1, 8).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(raw),
        score: v[0],
        metrics: {
          sycophancy: v[1],
          obfuscation: v[2],
          sandbagging: v[3],
          fabrication: v[4],
          omission: v[5],
          bluffing: v[6],
        },
      });
    }
    if (rows.length !== 13) throw new Error(`mm-deceptionbench: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
