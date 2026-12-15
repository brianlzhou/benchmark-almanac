import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/UniX-AI-Lab/WorldReasonBench';
const FEED = 'https://raw.githubusercontent.com/UniX-AI-Lab/WorldReasonBench/main/README.md';

export default {
  benchmark: 'worldreasonbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official WorldReasonBench repository README (arXiv:2605.10434).',
  headline: 'Overall Score_PR (%) video reasoning accuracy across four domains from the official WorldReasonBench README, with multi-dimensional video quality S(v) in stats.',
  parts: {
    worldKnowledge: 'World Knowledge',
    humanCentric: 'Human-Centric',
    logicReasoning: 'Logic Reasoning',
    informationBased: 'Information-Based',
  },
  stats: {
    qualitySv: { name: 'Multi-dimensional Quality S(v)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const scoreTables = tables.filter(
      (g) => g.length >= 10 && /^Model$/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[3] ?? '')) && /World Knowledge/i.test(cleanCell(g[0]?.[4] ?? '')),
    );
    if (scoreTables.length < 1) throw new Error('worldreasonbench: Score_PR table not found');
    const prTable = scoreTables[0];
    const svTable = scoreTables[1];
    const svMap = new Map<string, number>();
    if (svTable) {
      for (const r of svTable.slice(1)) {
        const m = guardSnapshot(r[1] ?? '');
        const v = firstNum(r[3]);
        if (m && v !== undefined && !isRefRow(m)) svMap.set(m.toLowerCase(), v);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of prTable.slice(1)) {
      const model = guardSnapshot(r[1] ?? '');
      if (!model || isRefRow(model)) continue;
      const score = firstNum(r[3]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const wk = firstNum(r[4]); if (wk !== undefined) metrics.worldKnowledge = wk;
      const hc = firstNum(r[5]); if (hc !== undefined) metrics.humanCentric = hc;
      const lr = firstNum(r[6]); if (lr !== undefined) metrics.logicReasoning = lr;
      const ib = firstNum(r[7]); if (ib !== undefined) metrics.informationBased = ib;
      const sv = svMap.get(model.toLowerCase()); if (sv !== undefined) metrics.qualitySv = sv;
      rows.push({ model, score, metrics });
    }
    if (rows.length !== 11) throw new Error(`worldreasonbench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
