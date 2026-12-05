// AbstainEQA / Abstention-EQA (Nanyang Technological University and Peking University, CVPR 2026 Highlight,
// arXiv:2512.04597): abstention in embodied question answering across five abstention categories. Parses Table 2
// (Abstention recall % across abstention types and Overall %) from arXiv HTML. Excludes the Humans reference row.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2512.04597';

const board: Leaderboard = {
  benchmark: 'abstention-eqa',
  static: 'paper',
  url: 'https://arxiv.org/abs/2512.04597',
  feed: `${FEED} (Table 2)`,
  terms: PAPER_TERMS,
  notModels: /^Humans$/i,
  aliases: {
    'Qwen3-VL-4B': 'qwen3-vl-4b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
  },
  parts: {
    referentialUnderspecification: { name: 'Referential underspecification', group: 'Abstention type', unit: '%', better: 'higher' },
    informationUnavailable: { name: 'Information unavailable', group: 'Abstention type', unit: '%', better: 'higher' },
    actionabilityLimitation: { name: 'Actionability limitation', group: 'Abstention type', unit: '%', better: 'higher' },
    falsePresupposition: { name: 'False presupposition', group: 'Abstention type', unit: '%', better: 'higher' },
    preferenceDependence: { name: 'Preference dependence', group: 'Abstention type', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const tbl = ts.find(
      (t) =>
        t.length >= 7 &&
        t[0]?.[0] === 'Model' &&
        t[0]?.some((c) => /Referential Underspecification/i.test(c)) &&
        t[0]?.some((c) => /Overall/i.test(c)),
    );
    if (!tbl) throw new Error('AbstainEQA Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[0]?.trim();
      if (!model || /^Humans$/i.test(model) || r.length < 7) continue;
      rows.push({
        model,
        score: numberCell(r[6]),
        metrics: {
          referentialUnderspecification: numberCell(r[1]),
          informationUnavailable: numberCell(r[2]),
          actionabilityLimitation: numberCell(r[3]),
          falsePresupposition: numberCell(r[4]),
          preferenceDependence: numberCell(r[5]),
        },
      });
    }
    return checked(rows, 6);
  },
};

export default board;
