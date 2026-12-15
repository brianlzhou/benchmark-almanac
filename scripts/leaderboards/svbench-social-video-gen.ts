import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.21507';

const MODEL_MAP: Record<string, string> = {
  'Hailuo02-S': 'Hailuo 02 Standard',
  'kling2.5-turbo': 'Kling 2.5 Turbo',
  Sora2pro: 'Sora 2 Pro',
  'Veo-3.1': 'Veo 3.1',
  'Longcat-Video': 'LongCat-Video',
  'Wan2.2': 'Wan 2.2 (variant unspecified)',
};

const SUBTASKS: [string, string, string, string][] = [
  ['Detour Reaching', 'detourReaching', 'Detour Reaching', 'Goal Directed Action'],
  ['Tool Selection', 'toolSelection', 'Tool Selection', 'Goal Directed Action'],
  ['Gaze Following', 'gazeFollowing', 'Gaze Following', 'Joint Attention and Perspective'],
  ['Pointing Comprehension', 'pointingComp', 'Pointing Comprehension', 'Joint Attention and Perspective'],
  ['Joint Engagement', 'jointEngagement', 'Joint Engagement', 'Joint Attention and Perspective'],
  ['Turn Taking', 'turnTaking', 'Turn Taking', 'Social Coordination'],
  ['Leader Follower Coord', 'leaderFollower', 'Leader-Follower Coordination', 'Social Coordination'],
  ['Emotion Contagion', 'emotionContagion', 'Emotion Contagion', 'Emotion and Prosocial Behavior'],
  ['Instrumental Helping', 'instrumentalHelping', 'Instrumental Helping', 'Emotion and Prosocial Behavior'],
  ['Empathic Concern', 'empathicConcern', 'Empathic Concern', 'Emotion and Prosocial Behavior'],
  ['Costly Helping', 'costlyHelping', 'Costly Helping', 'Emotion and Prosocial Behavior'],
  ['Proxemics Personal Space', 'proxemics', 'Proxemics Personal Space', 'Social Norms and Spacing'],
  ['Queue Behavior', 'queueBehavior', 'Queue Behavior', 'Social Norms and Spacing'],
  ['Dominance Display', 'dominanceDisplay', 'Dominance Display', 'Social Norms and Spacing'],
  ['Helping Based on Visual Perspective', 'visualPerspectiveHelping', 'Helping Based on Visual Perspective', 'Multi-Agent Social Strategy'],
];

export default {
  benchmark: 'svbench-social-video-gen',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SVBench (Social Video) (arXiv:${ARXIV}) HTML Table 2, arXiv.org perpetual non-exclusive license.`,
  headline: 'SVBench overall social reasoning pass-rate score (0 to 100) across 15 short-video social cognition paradigms from Table 2.',
  parts: Object.fromEntries(SUBTASKS.map(([, key, name, group]) => [key, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /15 Tasks Across 8 Models/i.test(x.caption));
    if (!t) throw new Error('svbench-social-video-gen: Table 2 not found');

    const header = t.rows[1] ?? [];
    const subMap = new Map(SUBTASKS.map(([raw, key]) => [raw.toLowerCase(), key]));

    const rows: LeaderboardRow[] = [];
    for (let c = 2; c < header.length; c++) {
      const raw = (header[c] ?? '').trim();
      if (!raw) continue;
      let overall: number | undefined;
      const metrics: Record<string, number> = {};
      for (const r of t.rows.slice(2)) {
        const dim = (r[0] ?? '').trim();
        const sub = (r[1] ?? '').trim();
        const v = firstNum(r[c]);
        if (v === undefined) continue;
        if (/^Overall$/i.test(dim)) {
          overall = round(v, 1);
        } else {
          const k = subMap.get(sub.toLowerCase());
          if (k) metrics[k] = round(v, 1);
        }
      }
      if (overall === undefined) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: overall,
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`svbench-social-video-gen: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
