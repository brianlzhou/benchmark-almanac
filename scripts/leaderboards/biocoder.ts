import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://biocoder-benchmark.github.io/';

export default {
  benchmark: 'biocoder',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the BioCoder project page (arXiv:2308.16458).',
  headline: 'BioCoder-Py bioinformatics Python code generation Pass@1 (%) from the official project page.',
  stats: {
    temperature: { name: 'Completion temperature', unit: 'score' },
    topP: { name: 'Completion top-p', unit: 'score' },
    completionLength: { name: 'Configured completion length', unit: 'count' },
    pass5: { name: 'Pass@5', unit: '%', better: 'higher' },
    pass10: { name: 'Pass@10', unit: '%', better: 'higher' },
    pass20: { name: 'Pass@20', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(URL)).replace(/<!--[\s\S]*?-->/g, '');
    const tblMatch = html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
    if (!tblMatch) throw new Error('biocoder: BioCoder-Py table not found');
    const trs = [...tblMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];

    const rows: LeaderboardRow[] = [];
    for (const tr of trs.slice(1)) {
      const tds = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (tds.length < 7) continue;
      const modelHtml = (tds[1] ?? '').replace(/<p\b[\s\S]*$/i, '').replace(/<a\b[\s\S]*$/i, '');
      const name = cleanCell(modelHtml);
      if (!name || isRefRow(name)) continue;
      const p1 = firstNum(cleanCell(tds[3] ?? ''));
      if (p1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const details = cleanCell(tds[2]).match(/^Completion\s+t=([\d.]+),\s*top-p=([\d.]+)\s+len\s*=\s*(\d+)$/);
      if (details) {
        metrics.temperature = Number(details[1]);
        metrics.topP = Number(details[2]);
        metrics.completionLength = Number(details[3]);
      }
      const p5 = firstNum(cleanCell(tds[4] ?? '')); if (p5 !== undefined) metrics.pass5 = round(p5, 2);
      const p10 = firstNum(cleanCell(tds[5] ?? '')); if (p10 !== undefined) metrics.pass10 = round(p10, 2);
      const p20 = firstNum(cleanCell(tds[6] ?? '')); if (p20 !== undefined) metrics.pass20 = round(p20, 2);
      rows.push({
        model: guardSnapshot(name),
        score: round(p1, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`biocoder: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
