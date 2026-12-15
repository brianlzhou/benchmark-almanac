import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function parseCornettoModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  const hi = s.match(/^(.+?)\s*\(High\)$/i);
  if (hi) return { model: guardSnapshot(hi[1].trim()), setting: 'high' };
  const rsn = s.match(/^(.+?)\s*\(R\.\)$/i);
  if (rsn) return { model: guardSnapshot(rsn[1].trim()), setting: 'reasoning' };
  return { model: guardSnapshot(s) };
}

const board: Leaderboard = {
  benchmark: 'cornetto-network-repair',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.22513',
  feed: 'https://arxiv.org/html/2604.22513',
  terms: 'Table 2 from the Cornetto paper (arXiv:2604.22513, CC BY 4.0).',
  headline: 'Network repair Fix Score (%) measuring the proportion of resolved routing specifications relative to initial violations and regressions.',
  parts: {
    localization: 'Localization',
    diagnosis: 'Diagnosis',
    successRate: 'Full Success Rate',
  },
  stats: {
    regression: { name: 'Regression rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.22513');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /restoring network state/i.test(x.caption));
    if (!t) throw new Error('Cornetto Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const fixScore = firstNum(r[1]);
      if (fixScore === undefined) continue;
      const localization = firstNum(r[2]);
      const diagnosis = firstNum(r[3]);
      const regression = firstNum(r[4]);
      const successRate = firstNum(r[5]);
      const cost = firstNum(r[6]);
      const { model, setting } = parseCornettoModel(name);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: fixScore,
        ...(cost !== undefined ? { cost } : {}),
        metrics: {
          ...(localization !== undefined ? { localization } : {}),
          ...(diagnosis !== undefined ? { diagnosis } : {}),
          ...(regression !== undefined ? { regression } : {}),
          ...(successRate !== undefined ? { successRate } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
