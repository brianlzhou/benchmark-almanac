// The site averages vertical means weighted by task count. Read the data literal without executing JS.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
export interface FleData {
  meta: { updated: string; scoredTasks: number };
  models: { id: string; name: string; note?: string }[];
  scores: Record<string, { tasks: string[]; summary: Record<string, [number, number, number]> }>;
}
export function fleRows(data: FleData): LeaderboardRow[] {
  const verticals = Object.entries(data.scores);
  const count = verticals.reduce((s, [, v]) => s + v.tasks.length, 0);
  if (!count || count !== data.meta.scoredTasks) throw new Error('FLE task count changed');
  return data.models.map(m => {
    let shortSum = 0, detailedSum = 0;
    const metrics: Record<string, number> = {};
    for (const [id, v] of verticals) {
      const values = v.summary[m.id];
      if (!values || !values.slice(0, 2).every(v => typeof v === 'number' && Number.isFinite(v))) throw new Error(`Missing FLE summary for ${m.id}`);
      metrics[id] = values[0];
      shortSum += values[0] * v.tasks.length;
      detailedSum += values[1] * v.tasks.length;
    }
    metrics.detailedBrief = detailedSum / count;
    metrics.averageBriefs = (shortSum + detailedSum) / (2 * count);
    return { model: m.name, score: shortSum / count, setting: ['short brief', m.note].filter(Boolean).join(', '), metrics };
  });
}
const feed = 'https://financelastexam.ai/assets/js/data.js';
const board: Leaderboard = {
  benchmark: 'finance-last-exam', url: 'https://financelastexam.ai/#leaderboard', feed,
  headline: 'Short-brief task-weighted overall score',
  stats: { detailedBrief: { name: 'Detailed-brief overall score', unit: 'score', better: 'higher' }, averageBriefs: { name: 'Average across both briefs', unit: 'score', better: 'higher' } },
  terms: 'Public official leaderboard summaries, credited to Finance Last Exam. No private task files are fetched.',
  parts: { pe: 'PE and fundamental research', ib: 'Investment banking', hf: 'Asset management and risk', cdd: 'Consulting and due diligence', ins: 'Insurance' },
  async fetch() {
    const source = await fetchText(feed);
    const start = source.indexOf('window.FLE =');
    if (start < 0) throw new Error('FLE data assignment missing');
    return fleRows(jsLiteral<FleData>(source, source.indexOf('{', start)));
  },
};
export default board;
