import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://zhangzi-a.github.io/SkillFlow-project-page/';

export default {
  benchmark: 'skillflow',
  static: 'paper',
  harnesses: 'system',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official SkillFlow project page (arXiv:2604.17308).',
  headline: 'Skills Evolve task completion rate (%comp.) across agent harnesses and frontier LLMs from the official SkillFlow project page, with Vanilla %comp., turns, and cost in stats.',
  stats: {
    vanillaComp: { name: 'Vanilla completion rate', unit: '%', better: 'higher' },
    turns: { name: 'Skills Evolve mean turns', unit: 'count', better: 'lower' },
    costUsd: { name: 'Skills Evolve mean cost', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 8 && /^Agent$/i.test(g[0]?.[0] ?? '') && /^Model$/i.test(g[0]?.[1] ?? '') && /Skills Evolve/i.test(g[0]?.[3] ?? ''),
    );
    if (!t) throw new Error('skillflow: main results table not found');
    let currentAgent = '';
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 11) continue;
      let off = 0;
      if (r.length >= 16) {
        currentAgent = cleanCell(r[0] ?? '');
        off = 1;
      }
      const model = guardSnapshot(r[off] ?? '');
      if (!model || isRefRow(model)) continue;
      const seComp = firstNum(r[off + 5]);
      if (seComp === undefined) continue;
      const metrics: Record<string, number> = {};
      const van = firstNum(r[off + 1]); if (van !== undefined) metrics.vanillaComp = van;
      const turns = firstNum(r[off + 6]); if (turns !== undefined) metrics.turns = turns;
      const cost = firstNum(r[off + 7]); if (cost !== undefined) metrics.costUsd = cost;
      rows.push({ model, ...(currentAgent ? { harness: currentAgent } : {}), score: seComp, metrics });
    }
    if (rows.length < 8) throw new Error(`skillflow: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
