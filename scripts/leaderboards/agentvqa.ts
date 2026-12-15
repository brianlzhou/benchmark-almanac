import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/zlab-princeton/AgentVQA';
const FEED = 'https://raw.githubusercontent.com/zlab-princeton/AgentVQA/main/README.md';

const PARTS: [string, string, number][] = [
  ['webAgents', 'Web Agents', 1],
  ['egocentricVideos', 'Egocentric Videos', 2],
  ['games', 'Games', 3],
  ['spatialPlanning', 'Spatial Planning', 4],
  ['robotics', 'Robotics', 5],
];

export default {
  benchmark: 'agentvqa',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official AgentVQA repository README (arXiv:2610.31494).',
  headline: 'Overall accuracy (%) across 1,000 multimodal agent VQA tasks spanning five domains from the official AgentVQA README.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 18 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Web Agents/i.test(cleanCell(g[0]?.[1] ?? '')) && /^Overall$/i.test(cleanCell(g[0]?.[6] ?? '')),
    );
    if (!t) throw new Error('agentvqa: Main Results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = cleanCell(r[0] ?? '');
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[6]);
      if (score === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      const sm = raw.match(/^(.*?)\s*\((thinking-(?:high|medium|low|none))\)\s*$/i);
      if (sm) {
        model = sm[1].trim();
        setting = sm[2].toLowerCase();
      }
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model: guardSnapshot(model), ...(setting ? { setting } : {}), score, metrics });
    }
    if (rows.length < 18) throw new Error(`agentvqa: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
