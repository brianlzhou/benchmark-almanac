import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://hanghuacs.github.io/MMComposition/';

export default {
  benchmark: 'mmcomposition',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the MMCOMPOSITION project page (arXiv:2410.09733).',
  headline: 'MMCOMPOSITION overall compositional vision-language accuracy (%) across perception, reasoning, and probing splits from the project page.',
  parts: {
    perception: 'Perception',
    reasoning: 'Reasoning',
    probing: 'Probing',
  },
  stats: {
    llmParams: { name: 'LLM parameters', unit: 'billions' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(URL)).replace(/<!--[\s\S]*?-->/g, '');
    const tblMatch = html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
    if (!tblMatch) throw new Error('mmcomposition: leaderboard table not found');
    const trs = [...tblMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (trs.length < 10) throw new Error('mmcomposition: too few table rows');

    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const tr of trs.slice(1)) {
      const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((m) => m[1]);
      if (cells.length < 5) continue;
      const modelHtml = (cells[1] ?? '').replace(/<p\b[\s\S]*$/i, '');
      const name = cleanCell(modelHtml).replace(/^INF-LLaVA\*$/i, 'INF-LLaVA-star');
      if (!name || isRefRow(name)) continue;
      const overall = firstNum(cleanCell(cells[4] ?? ''));
      if (overall === undefined) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const metrics: Record<string, number> = {};
      const size = cleanCell(cells[2] ?? '').match(/^(\d+(?:\.\d+)?)B$/);
      if (size) metrics.llmParams = Number(size[1]);
      const day = cleanCell(cells[3] ?? '').match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
      const perc = firstNum(cleanCell(cells[5] ?? ''));
      const reas = firstNum(cleanCell(cells[6] ?? ''));
      const prob = firstNum(cleanCell(cells[7] ?? ''));
      if (perc !== undefined) metrics.perception = round(perc, 2);
      if (reas !== undefined) metrics.reasoning = round(reas, 2);
      if (prob !== undefined) metrics.probing = round(prob, 2);
      rows.push({
        model: guardSnapshot(name),
        ...(day ? { date: day.slice(1).join('-') } : {}),
        score: round(overall, 2),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`mmcomposition: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
