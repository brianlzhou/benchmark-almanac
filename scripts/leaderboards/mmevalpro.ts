import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://mmevalpro.github.io/';

export default {
  benchmark: 'mmevalpro',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the MMEvalPro project page (arXiv:2407.00468).',
  headline: 'MMEvalPro average genuine accuracy (%) across calibrated MMMU, ScienceQA, and MathVista question triplets from the project page.',
  stats: {
    avgAccuracy: { name: 'Average accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = parseHtmlTables(html).find((g) => /mmevalpro/i.test((g[0] ?? []).join(' ')));
    if (!t) throw new Error('mmevalpro: leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 4) continue;
      let name = cleanCell(r[1] ?? '');
      if (!name || isRefRow(name) || /genuine accuracy/i.test(name)) continue;
      if (/^GPT-4o-0513$/i.test(name)) name = 'gpt-4o-2024-05-13';
      const avgCell = cleanCell(r[3] ?? '');
      const m = avgCell.match(/(\d+(?:\.\d+)?)\s*%?\s*\/\s*(\d+(?:\.\d+)?)/);
      if (!m) continue;
      const genuine = Number(m[1]);
      const rawAvg = Number(m[2]);
      rows.push({
        model: guardSnapshot(name),
        score: round(genuine, 2),
        metrics: { avgAccuracy: round(rawAvg, 2) },
      });
    }
    if (rows.length < 8) throw new Error(`mmevalpro: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
