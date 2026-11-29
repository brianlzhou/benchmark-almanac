// OSWorkerBench main instruction-only results from Table 18 of arXiv:2608.15930 (Tencent UI-Mate).
// Headline is overall strict binary success rate (%) across all 100 tasks, with the overlapping
// Multi-App (49 tasks) and Long-Memory (67 tasks) binary success rates in parts and the checkpoint
// progress score (%) in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const PAPER = 'https://arxiv.org/abs/2608.15930';
const HTML = 'https://arxiv.org/html/2608.15930';

const board: Leaderboard = {
  benchmark: 'osworkerbench',
  static: 'paper',
  url: PAPER,
  feed: `${HTML} (Table 18)`,
  terms: PAPER_TERMS,
  parts: {
    multiApp: { name: 'Multi-app (49 tasks)', group: 'Subset' },
    longMemory: { name: 'Long-memory (67 tasks)', group: 'Subset' },
  },
  stats: {
    progressScore: { name: 'Checkpoint progress score', unit: '%', better: 'higher' },
  },
  aliases: {
    'GPT-5.6-Sol': 'gpt-5-6-sol',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'Qwen3.6-27B': 'qwen3-6-27b',
    'Kimi-K2.6': 'kimi-k2-6',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(HTML);
    const tables = flatPaperTables(html).map(grid);
    const t = tables.find(
      (g) =>
        g[0]?.[0] === 'Model' &&
        g[0]?.[2]?.includes('Progress Score') &&
        g[1]?.[3]?.includes('Multi-'),
    );
    if (!t) throw new Error('OSWorkerBench main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 6) continue;
      if (!/^\d+(?:\.\d+)?$/.test(r[5]?.trim() ?? '')) continue;
      let model = r[0]
        .replace(/^\s*(?:\[\]\s*)+/, '')
        .replace(/\s*\(Ours\)\s*/gi, '')
        .replace(/\s+(?:[A-Z][A-Za-z-]+\s+(?:et al\.|Team|AI)\s*\[\d{4}[a-z]?\])\s*$/i, '')
        .trim();
      const size = r[1]?.trim();
      if (size && /^(?:Qwen3\.[56]|UI-Mate|UI-TARS-1\.5)$/i.test(model) && !model.includes(size)) {
        model = `${model}-${size}`;
      }
      rows.push({
        model,
        score: numberCell(r[5]),
        metrics: {
          progressScore: numberCell(r[2]),
          multiApp: numberCell(r[3]),
          longMemory: numberCell(r[4]),
        },
      });
    }
    return checked(rows, 10);
  },
};
export default board;
