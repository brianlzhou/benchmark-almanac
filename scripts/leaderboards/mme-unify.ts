import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const URL = 'https://mme-unify.github.io/';
const groups = [
  ['Understanding', ['SIPU', 'MTITU', 'VPU', 'Avg']],
  ['Generation', ['CVIG', 'FIR', 'TIE', 'TIG', 'TVG', 'VP', 'Avg']],
  ['Unify', ['IEE', 'CSQ', 'AL', 'SD', 'VCoT', 'Avg']],
] as const;
const fields = groups.flatMap(([group, labels]) => labels.map(label => ({
  group, label, key: label === 'Avg' ? group + 'Average' : label,
})));

export default {
  benchmark: 'mme-unify',
  static: 'paper',
  parts: Object.fromEntries(fields.map(({ group, key, label }) => [
    key, { name: label === 'Avg' ? 'Average' : label, group, unit: 'score', better: 'higher' },
  ])),
  aliases: { 'Gemini2.0-flash-exp': 'gemini-2-0-flash-dec-2024' },
  url: URL,
  feed: URL,
  terms: 'Static paper results published on the MME-Unify project page (arXiv:2504.03641).',
  headline: 'MME-Unify overall unified multimodal understanding and generation score (0 to 100, higher is better) from the official project page.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = (await fetchText(URL)).replace(/<!--[\s\S]*?-->/g, '');
    const tbls = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)];
    const tblMatch = tbls.find((m) => /SIPU/i.test(m[1]) && /Overall/i.test(m[1]));
    if (!tblMatch) throw new Error('mme-unify: leaderboard table not found');
    const trs = [...tblMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];

    const rows: LeaderboardRow[] = [];
    const labels = [...trs[1][1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map(m => cleanCell(m[1]));
    if (labels.slice(2).join('|') !== fields.map(f => f.label).join('|')) throw new Error('Unexpected MME-Unify split columns');
    for (const tr of trs) {
      const tds = [...tr[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (tds.length < 6) continue;
      const modelHtml = (tds[1] ?? '').replace(/<p\b[\s\S]*$/i, '');
      const name = cleanCell(modelHtml);
      if (!name || isRefRow(name)) continue;
      const score = firstNum(cleanCell(tds[4] ?? ''));
      if (score === undefined) continue;
      if (tds.length !== 5 + fields.length) throw new Error('Incomplete MME-Unify row');
      const metrics: Record<string, number> = {};
      fields.forEach(({ key }, i) => {
        const cell = cleanCell(tds[i + 5]);
        if (cell === '-' || !cell) return;
        if (!/^\d+(?:\.\d+)?$/.test(cell)) throw new Error('Unexpected MME-Unify ' + key);
        metrics[key] = Number(cell);
      });
      rows.push({ model: guardSnapshot(name), score: round(score, 1), metrics });
    }
    if (rows.length < 8) throw new Error(`mme-unify: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
