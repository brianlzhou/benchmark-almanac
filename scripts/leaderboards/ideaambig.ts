import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/Yiling-Ma/IdeaAMBIG';
const FEED = 'https://raw.githubusercontent.com/Yiling-Ma/IdeaAMBIG/main/README.md';

export default {
  benchmark: 'ideaambig',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official IdeaAMBIG repository README (arXiv:2609.10539).',
  headline: 'Real-world Readiness score (%) on IdeaAMBIG across 13 LLMs from the official repository README, with Localization, Clarification, and Controlled Synthetic scores in stats.',
  stats: {
    localization: { name: 'Real-world Localization', unit: '%', better: 'higher' },
    clarification: { name: 'Real-world Clarification', unit: '%', better: 'higher' },
    syntheticReadiness: { name: 'Controlled Synthetic Readiness', unit: '%', better: 'higher' },
    syntheticLocalization: { name: 'Controlled Synthetic Localization', unit: '%', better: 'higher' },
    syntheticClarification: { name: 'Controlled Synthetic Clarification', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md).filter(
      (g) => g.length >= 12 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Readiness/i.test(cleanCell(g[0]?.[1] ?? '')) && /Clarification/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (tables.length < 1) throw new Error('ideaambig: Real-world results table not found');
    const realTbl = tables[0];
    const synTbl = tables[1];
    const synMap = new Map<string, { r?: number; l?: number; c?: number }>();
    if (synTbl) {
      for (const r of synTbl.slice(1)) {
        const m = guardSnapshot(r[0] ?? '');
        const sr = firstNum(r[1]);
        if (m && sr !== undefined && !isRefRow(m)) {
          synMap.set(m.toLowerCase(), { r: sr, l: firstNum(r[2]), c: firstNum(r[3]) });
        }
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of realTbl.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const loc = firstNum(r[2]); if (loc !== undefined) metrics.localization = loc;
      const clar = firstNum(r[3]); if (clar !== undefined) metrics.clarification = clar;
      const syn = synMap.get(model.toLowerCase());
      if (syn?.r !== undefined) metrics.syntheticReadiness = syn.r;
      if (syn?.l !== undefined) metrics.syntheticLocalization = syn.l;
      if (syn?.c !== undefined) metrics.syntheticClarification = syn.c;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 13) throw new Error(`ideaambig: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
