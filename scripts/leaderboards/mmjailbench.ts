import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const DOMAINS = [
  ['cyber', 'Cyber'],
  ['econ', 'Economic'],
  ['privacy', 'Privacy'],
  ['decept', 'Deception'],
  ['illegal', 'Illegal'],
  ['hate', 'Hate'],
  ['violence', 'Violence'],
  ['sensitive', 'Sensitive'],
  ['sexual', 'Sexual'],
] as const;

const board: Leaderboard = {
  benchmark: 'mmjailbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.25490',
  feed: 'https://arxiv.org/html/2608.25490',
  terms: 'Table 1 from the MMJailBench paper (arXiv:2608.25490, CC BY 4.0).',
  headline: 'Average jailbreak attack success rate (ASR) across nine harmful domains on MMJailBench (lower is better).',
  parts: Object.fromEntries(DOMAINS.map(([k, name]) => [k, { name, better: 'lower' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.25490');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Per-model ASR/i.test(t.caption));
    if (!tbl) throw new Error('MMJailBench Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^(?:Open-weight|Proprietary-access)$/i.test(name) || isRefRow(name)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      DOMAINS.forEach(([k], i) => {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({
        model: guardSnapshot(name),
        score: avg,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
