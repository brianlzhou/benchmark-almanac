import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Qwen3.8 Max (0902)': 'Qwen3.8-Max',
  'DeepSeek V4 Flash 0731': 'DeepSeek-V4-Flash',
  'DeepSeek V4 Pro 0813': 'DeepSeek-V4-Pro',
};

const board: Leaderboard = {
  benchmark: 'toolbottleneckbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.21098',
  feed: 'https://arxiv.org/html/2610.21098',
  terms: 'Table 4 from the ToolBottleneckBench paper (arXiv:2610.21098, CC BY 4.0).',
  headline: 'Base verified task success (Base VTS) across 36 synthetic enterprise tool-execution families.',
  stats: {
    routedMenuEffect: { name: 'Routed Visible-Menu Effect', unit: 'score' },
    fixedMenuEffect: { name: 'Fixed Visible-Menu Effect', unit: 'score' },
    truncRate: { name: 'Truncation Rate', unit: '%', better: 'lower' },
    costUsd: { name: 'Run Cost', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.21098');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+4\b/i.test(t.caption) && /21 configurations/i.test(t.caption));
    if (!tbl) throw new Error('ToolBottleneckBench Table 4 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Configuration$/i.test(raw) || isRefRow(raw)) continue;
      const baseVts = firstNum(r[3]);
      const vRouted = firstNum(r[4]?.replace(/-\s+/g, '-'));
      const vFixed = firstNum(r[5]?.replace(/-\s+/g, '-'));
      const trunc = firstNum(r[7]);
      const usd = firstNum(r[8]);
      if (baseVts === undefined) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: baseVts,
        metrics: {
          ...(vRouted !== undefined ? { routedMenuEffect: vRouted } : {}),
          ...(vFixed !== undefined ? { fixedMenuEffect: vFixed } : {}),
          ...(trunc !== undefined ? { truncRate: trunc } : {}),
          ...(usd !== undefined ? { costUsd: usd } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
