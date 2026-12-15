import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2611.27734';

export default {
  benchmark: 'autoontologybench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AutoOntologyBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: 'AutoOntologyBench direct baseline overall task success rate (TSR %) across application, repair, organization, and construction tasks from Table 1.',
  parts: {
    application: 'Application',
    repair: 'Repair',
    organization: 'Organization',
    construction: 'Construction',
  },
  stats: {
    tokensPerValidSuccess: { name: 'Tokens per valid success', unit: 'tokens', better: 'lower' },
    callsPerValidSuccess: { name: 'API calls per valid success', unit: 'count', better: 'lower' },
    secondsPerValidSuccess: { name: 'Wall time per valid success', unit: 'seconds', better: 'lower' },
    common7MacroF1: { name: 'Common-7 mapping macro-F1', unit: 'score', better: 'higher' },
    common7Coverage: { name: 'Common-7 mapping coverage', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /TSR/i.test((x.rows[0] ?? []).join(' ')));
    if (!t) throw new Error('autoontologybench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      let name = (r[0] ?? '').trim();
      if (!name || isRefRow(name)) continue;
      if (/^GPT6-sol$/i.test(name)) name = 'GPT-6-Sol';
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const app = firstNum(r[1]); if (app !== undefined) metrics.application = round(app, 1);
      const rep = firstNum(r[2]); if (rep !== undefined) metrics.repair = round(rep, 1);
      const org = firstNum(r[3]); if (org !== undefined) metrics.organization = round(org, 1);
      const con = firstNum(r[4]); if (con !== undefined) metrics.construction = round(con, 1);
      // The cost columns use successes as the denominator, not tasks attempted.
      if (/^Cost per valid success/.test(t.rows[0][6]) && t.rows[1].slice(6, 9).join('|') === 'Tokens|API calls|Wall (s)') {
        const tokenCell = r[6]?.match(/^(\d+(?:\.\d+)?)k$/);
        if (tokenCell) metrics.tokensPerValidSuccess = Number(tokenCell[1]) * 1000;
        if (/^\d+(?:\.\d+)?$/.test(r[7])) metrics.callsPerValidSuccess = Number(r[7]);
        if (/^\d+(?:\.\d+)?$/.test(r[8])) metrics.secondsPerValidSuccess = Number(r[8]);
      }
      if (t.rows[0][9] === 'Mapping (Common-7)' && /^Macro-F1/.test(t.rows[1][9]) && /^Coverage/.test(t.rows[1][10])) {
        if (/^\d+(?:\.\d+)?$/.test(r[9])) metrics.common7MacroF1 = Number(r[9]);
        if (/^\d+(?:\.\d+)?%$/.test(r[10])) metrics.common7Coverage = Number(r[10].slice(0, -1));
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(overall, 1),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 6) throw new Error(`autoontologybench: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
