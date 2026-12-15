import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.08036';

// Tabletop = 399 episodes, Indoor = 189 episodes (588 total)
const N_TABLETOP = 399;
const N_INDOOR = 189;
const N_TOTAL = N_TABLETOP + N_INDOOR;

const leaderboard: Leaderboard = {
  benchmark: 'robograph-task-state',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Episode-weighted closed-loop semantic success rate (%) across 588 tabletop and indoor episodes (Table 1)',
  terms: `Scores parsed from Table 1 of the RoboGraph-Task-State paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    tabletop: { name: 'Tabletop', note: 'Tabletop success rate across 399 episodes (%)' },
    indoor: { name: 'Indoor', note: 'Indoor success rate across 189 episodes (%)' },
  },
  stats: {
    tabletopSteps: { name: 'Tabletop mean steps', unit: 'count', note: 'Mean number of non-stop action steps (Table 1).' },
    indoorSteps: { name: 'Indoor mean steps', unit: 'count', note: 'Mean number of non-stop action steps (Table 1).' },
    tabletopSsal: { name: 'Tabletop SSAL', note: 'Tabletop success-weighted state-alignment length', unit: 'score', better: 'higher' },
    indoorSsal: { name: 'Indoor SSAL', note: 'Indoor success-weighted state-alignment length', unit: 'score', better: 'higher' },
    tabletopAer: { name: 'Tabletop AER', note: 'Tabletop action execution rate (%)', unit: '%', better: 'higher' },
    indoorAer: { name: 'Indoor AER', note: 'Indoor action execution rate (%)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t = tables.find((tbl) => /Table\s+1\b/i.test(tbl.caption) && tbl.rows.some((r) => /Tabletop/i.test(r.join(' '))));
    if (!t) throw new Error('robograph-task-state: Table 1 not found');

    let open: boolean | undefined;
    const out: LeaderboardRow[] = [];
    for (const r of t.rows) {
      if (r[0] === 'Closed-source models') open = false;
      if (r[0] === 'Open-source models') open = true;
      if (r.length < 17) continue;
      const raw = cleanModel(r[0] ?? '');
      if (!raw || /^(model|closed-source|open-source)/i.test(raw)) continue;
      const tSr = firstNum(r[2] ?? '');
      const iSr = firstNum(r[10] ?? '');
      if (tSr === undefined || iSr === undefined) continue;

      const weightedSr = round2((N_TABLETOP * tSr + N_INDOOR * iSr) / N_TOTAL);
      const metrics: Record<string, number> = {
        tabletop: round2(tSr),
        indoor: round2(iSr),
      };
      const tabletopSteps = firstNum(r[1]), indoorSteps = firstNum(r[9]);
      if (tabletopSteps !== undefined) metrics.tabletopSteps = tabletopSteps;
      if (indoorSteps !== undefined) metrics.indoorSteps = indoorSteps;
      const tSsal = firstNum(r[3] ?? '');
      const iSsal = firstNum(r[11] ?? '');
      const tAer = firstNum(r[4] ?? '');
      const iAer = firstNum(r[12] ?? '');
      if (tSsal !== undefined) metrics.tabletopSsal = round2(tSsal);
      if (iSsal !== undefined) metrics.indoorSsal = round2(iSsal);
      if (tAer !== undefined) metrics.tabletopAer = round2(tAer);
      if (iAer !== undefined) metrics.indoorAer = round2(iAer);

      out.push({
        model: raw,
        score: weightedSr,
        open,
        metrics,
      });
    }
    return out;
  },
};

export default leaderboard;
