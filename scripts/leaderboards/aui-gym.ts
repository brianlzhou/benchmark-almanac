import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://showlab.github.io/AUI/';

export default {
  benchmark: 'aui-gym',
  static: 'paper',
  harnesses: 'system',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official AUI-Gym project page (arXiv:2511.15567).',
  headline: 'CUA Success Rate (%) across coder backbones under Baseline and AUI-Gym iterative UI optimization settings from the official project page, with Functional Completeness in stats.',
  stats: {
    funcCompleteness: { name: 'Functional Completeness', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 8 && /^Coder$/i.test(g[0]?.[0] ?? '') && /^Method$/i.test(g[0]?.[1] ?? '') && /CUA Success Rate/i.test(g[1]?.[1] ?? ''),
    );
    if (!t) throw new Error('aui-gym: results table not found');
    let currentCoder = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 3) continue;
      let method: string;
      let fcCell: string;
      let cuaCell: string;
      if (r.length >= 4) {
        currentCoder = cleanCell(r[0] ?? '');
        method = cleanCell(r[1] ?? '');
        fcCell = r[2] ?? '';
        cuaCell = r[3] ?? '';
      } else {
        method = cleanCell(r[0] ?? '');
        fcCell = r[1] ?? '';
        cuaCell = r[2] ?? '';
      }
      const model = guardSnapshot(currentCoder);
      const cua = firstNum(cuaCell);
      if (!model || isRefRow(model) || cua === undefined) continue;
      const isOurs = /^\+\s*Ours$/i.test(method);
      const metrics: Record<string, number> = {};
      const fc = firstNum(fcCell); if (fc !== undefined) metrics.funcCompleteness = fc;
      rows.push({ model, ...(isOurs ? { harness: 'AUI-Gym' } : {}), score: cua, metrics });
    }
    if (rows.length !== 8) throw new Error(`aui-gym: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
