// SustainBench (Stanford, Caltech, UC Berkeley): static HTML task leaderboards.
// Aggregates the six DHS spatial regression tasks that share Test r^2 on the same evaluation protocol.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables, text } from '../lib/html.ts';

const URL = 'https://sustainlab-group.github.io/sustainbench/leaderboard/';

const DHS_TASKS: [RegExp, string, string][] = [
  [/^Poverty prediction over space$/i, 'povertySpace', 'Poverty over space'],
  [/^Child mortality rate$/i, 'childMortality', 'Child mortality rate'],
  [/^Women BMI$/i, 'womenBmi', 'Women BMI'],
  [/^Women educational attainment$/i, 'womenEducation', 'Women educational attainment'],
  [/^Water quality index$/i, 'waterQuality', 'Water quality index'],
  [/^Sanitation index$/i, 'sanitation', 'Sanitation index'],
];

const board: Leaderboard = {
  benchmark: 'sustainbench',
  url: URL,
  feed: `${URL} (static HTML DHS spatial tables)`,
  headline: 'SustainBench scores each SDG task separately, so the headline averages test R^2 across the six DHS spatial tasks with comparable scores.',
  terms: 'Public static GitHub Pages leaderboard published by the SustainBench authors.',
  parts: Object.fromEntries(DHS_TASKS.map(([, k, name]) => [k, { name, group: 'DHS task', unit: 'score' as const, better: 'higher' as const }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const blocks = [...html.matchAll(/(<h[1-4][^>]*>[\s\S]*?<\/h[1-4]>|<table\b[\s\S]*?<\/table>)/gi)];
    const byModel = new Map<string, { metrics: Record<string, number>; date?: string }>();
    let currentKey: string | undefined;
    for (const b of blocks) {
      if (b[0].startsWith('<h')) {
        const heading = text(b[0]);
        currentKey = DHS_TASKS.find(([re]) => re.test(heading))?.[1];
        continue;
      }
      if (!currentKey) continue;
      const t = tables(b[0])[0];
      if (!t || t.length < 2) continue;
      const head = t[0].map((c) => c.text);
      const iRank = head.findIndex((h) => /^Rank$/i.test(h));
      const iModel = head.findIndex((h) => /^Model$/i.test(h));
      const iVal = head.findIndex((h) => /r\^2/i.test(h));
      const iDate = head.findIndex((h) => /^Date$/i.test(h));
      if (iModel < 0 || iVal < 0) continue;
      for (const r of t.slice(1)) {
        const rank = iRank >= 0 ? r[iRank]?.text.trim() : '';
        if (rank.includes('*')) continue;
        const model = r[iModel]?.text.trim();
        const val = num(r[iVal]?.text);
        if (!model || val === undefined) continue;
        const rec = byModel.get(model) ?? { metrics: {} };
        rec.metrics[currentKey] = val;
        const d = iDate >= 0 ? r[iDate]?.text.trim().match(/^(\d{4}-\d{2}-\d{2})$/)?.[1] : undefined;
        if (d && (!rec.date || d > rec.date)) rec.date = d;
        byModel.set(model, rec);
      }
      currentKey = undefined;
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      const vals = Object.values(rec.metrics);
      if (vals.length < DHS_TASKS.length) continue;
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(4));
      rows.push({ model, score, setting: 'DHS spatial tasks', ...(rec.date ? { date: rec.date } : {}), metrics: rec.metrics });
    }
    if (!rows.length) throw new Error('SustainBench DHS task scores not found');
    return rows;
  },
};

export default board;
