import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-nac-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Sonnet 4.6': 'Claude Sonnet 4.6',
  'Opus 4.6': 'Claude Opus 4.6',
};

const board: Leaderboard = {
  benchmark: 'mlops-bench',
  static: 'paper',
  harnesses: 'system',
  reference: ['Base Agent'],
  url: 'https://arxiv.org/abs/2610.23506',
  feed: 'https://arxiv.org/html/2610.23506',
  terms: 'Table 6 from the MLOps-Bench paper (arXiv:2610.23506, CC BY 4.0).',
  headline: 'Task completion rate across 187 evaluation ML engineering tasks by agent framework and model.',
  stats: {
    testPassRate: { name: 'Test Pass Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2610.23506');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /Overall agent evaluation/i.test(t.caption));
    if (!tbl) throw new Error('MLOps-Bench Table 6 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const agent = r[0]?.trim() ?? '';
      const rawModel = r[2]?.trim() ?? '';
      if (!agent || !rawModel || /^agent$/i.test(agent) || isRefRow(rawModel)) continue;
      const comp = firstNum(r[3]);
      const pass = firstNum(r[4]);
      if (comp === undefined) continue;
      const mapped = MODEL_MAP[rawModel] ?? rawModel;
      const harness = /codex/i.test(agent)
        ? 'Codex'
        : /claude code/i.test(agent)
          ? 'Claude Code'
          : 'Base Agent';
      rows.push({
        model: guardSnapshot(mapped),
        harness,
        score: comp,
        ...(pass !== undefined ? { metrics: { testPassRate: pass } } : {}),
      });
    }
    return rows;
  },
};

export default board;
