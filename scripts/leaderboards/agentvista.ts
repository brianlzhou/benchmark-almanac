import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/hkust-nlp/AgentVista';
const FEED = 'https://raw.githubusercontent.com/hkust-nlp/AgentVista/main/README.md';

const PARTS: [string, string, number][] = [
  ['commerce', 'Commerce', 1],
  ['geography', 'Geography', 2],
  ['entertainment', 'Entertainment', 3],
  ['technology', 'Technology', 4],
  ['society', 'Society', 5],
  ['academics', 'Academics', 6],
  ['culture', 'Culture', 7],
  ['singleImage', 'Single-image', 8],
  ['multiImage', 'Multi-image', 9],
];

export default {
  benchmark: 'agentvista',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official AgentVista repository README (arXiv:2602.23166).',
  headline: 'Overall accuracy (%) across 209 multimodal agent queries from the official AgentVista README, with seven domain accuracies, single/multi-image splits, and average turns in stats.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  stats: {
    avgTurns: { name: 'Average turns', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 15 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Overall/i.test(cleanCell(g[0]?.[10] ?? '')),
    );
    if (!t) throw new Error('agentvista: Main Results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[10]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      const turns = firstNum(r[11]); if (turns !== undefined) metrics.avgTurns = turns;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 15) throw new Error(`agentvista: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
