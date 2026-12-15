import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2610.28819';
const pct = (v: number) => Math.round(v * 1000) / 10;

function firstNum(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/\d+\.\d+/);
  return m ? num(m[0]) : undefined;
}

function buildModelName(h0: string, h1: string): string {
  const a = h0.replace(/\s+/g, ' ').trim();
  const b = h1.replace(/\s+/g, ' ').trim();
  if (/^Qwen/i.test(b)) return b;
  if (/^GPT$/i.test(a) && /^OSS-20B$/i.test(b)) return 'GPT-OSS-20B';
  if (/^GPT$/i.test(a)) return `GPT-${b}`;
  if (/^GLM$/i.test(a)) return `GLM-${b}`;
  return `${a} ${b}`.replace(/\s+/g, ' ').trim();
}

export default {
  benchmark: 'ai21-lift-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 10 of arXiv:2610.28819 (LIFT-Bench, AI21 Labs, 2026).',
  headline: 'Overall average constraint-satisfaction score (%, equal weight on structured and flat splits) across all 17 closed- and open-weight models from Table 10 of arXiv:2610.28819, with structured and flat split averages in parts.',
  aliases: {
    'GPT-5.5': 'gpt-5-5',
    'GPT-5.6 Sol': 'gpt-5-6-sol',
    'GPT-5.6 Luna': 'gpt-5-6-luna',
    'GPT-5 nano': 'gpt-5-nano',
    'GPT-5.4 nano': 'gpt-5-4-nano',
    'Claude Opus 5': 'claude-opus-5',
    'Claude Fable 5': 'claude-fable-5',
    'Claude Opus 4.8': 'claude-opus-4-8',
    'Claude Sonnet 4.6': 'claude-sonnet-4-6',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'DeepSeek V4 Pro': 'deepseek-v4-pro',
    'GLM-5.2': 'glm-5-2',
    'GLM-5.3': 'glm-5-3',
    'Kimi K3': 'kimi-k3',
    'GPT-OSS-20B': 'gpt-oss-20b',
    'Qwen3-32B': 'qwen3-32b',
    'Qwen3.8-A95B': 'qwen3-8-2-4t-a95b',
  },
  parts: {
    structured: 'Structured splits avg (8 splits)',
    flat: 'Flat splits avg (2 splits)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const closed = tables.find(
      (g) => g.length >= 14 && (g[0]?.length ?? 0) === 11 && g[1]?.some((c) => /5\.6 Luna/i.test(c)) && g.some((r) => /^avg \(all\)$/i.test(r[0] ?? '')),
    );
    const open = tables.find(
      (g) => g.length >= 14 && (g[0]?.length ?? 0) === 8 && g[1]?.some((c) => /OSS-20B/i.test(c)) && g.some((r) => /^avg \(all\)$/i.test(r[0] ?? '')),
    );
    if (!closed || !open) throw new Error('ai21-lift-bench: Table 10 panels not found');
    const rows: LeaderboardRow[] = [];
    for (const t of [closed, open]) {
      const avgAll = t.find((r) => /^avg \(all\)$/i.test(r[0] ?? ''));
      const avgStr = t.find((r) => /^avg \(structured\)$/i.test(r[0] ?? ''));
      const avgFlat = t.find((r) => /^avg \(flat\)$/i.test(r[0] ?? ''));
      if (!avgAll) continue;
      for (let c = 1; c < t[0].length; c++) {
        const model = buildModelName(t[0][c] ?? '', t[1][c] ?? '');
        const score = firstNum(avgAll[c]);
        if (!model || score === undefined) continue;
        const metrics: Record<string, number> = {};
        const st = firstNum(avgStr?.[c]); if (st !== undefined) metrics.structured = pct(st);
        const fl = firstNum(avgFlat?.[c]); if (fl !== undefined) metrics.flat = pct(fl);
        rows.push({ model, score: pct(score), metrics });
      }
    }
    if (rows.length !== 17) throw new Error(`ai21-lift-bench: expected 17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
