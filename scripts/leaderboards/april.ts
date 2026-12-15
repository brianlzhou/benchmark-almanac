import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2610.20785';

export default {
  benchmark: 'april',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from APRIL (arXiv:${ARXIV}) HTML Table 2.`,
  headline: 'APRIL overall Social Scenario Analysis (SSA %) score across 2,196 Chinese social awareness instances from Table 2, with Social Action Recommendation (SAR) in stats.',
  stats: {
    sar: { name: 'Social action recommendation (SAR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Social Cues/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('april: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      let name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /black-box|white-box|open-source|llm avg/i.test(name)) continue;
      const ssa = firstNum(r[4]);
      if (ssa === undefined) continue;
      let setting: string | undefined;
      if (/\(T\)$/i.test(name)) { name = name.replace(/\s*\(T\)$/i, '').trim(); setting = 'thinking'; }
      else if (/\(NT\)$/i.test(name)) { name = name.replace(/\s*\(NT\)$/i, '').trim(); setting = 'non-thinking'; }
      name = name.replace(/^DS-/i, 'DeepSeek-');
      const sar = firstNum(r[5]);
      rows.push({
        model: guardSnapshot(name),
        score: round(ssa, 2),
        ...(setting ? { setting } : {}),
        ...(sar !== undefined ? { metrics: { sar: round(sar, 2) } } : {}),
      });
    }
    if (rows.length < 12) throw new Error(`april: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
