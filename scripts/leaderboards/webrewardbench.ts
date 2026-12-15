// The source reports no overall column in Table 8. The headline is the plain mean of the 4 splits' MRR (%), matching the four-split average method in Table 7.
// WebRewardBench evaluates web agent process reward models on Mind2Web (Cross-Task, Cross-Website, Cross-Domain) and WebArena Test.
// Table 8 reports MRR (%), step accuracy (%) and trajectory accuracy (%) across all 4 test splits for 7 models under Reference Checklist and Checklist Generation settings (18 rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2505.15277';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'webrewardbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2505.15277',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2505.15277 with robots.txt allowing HTML access.',
  headline: 'Table 8 reports Mean Reciprocal Rank (MRR, %) separately for Mind2Web Cross-Task, Cross-Website, Cross-Domain and WebArena Test without an overall column, so this is the plain mean of the four splits.',
  parts: {
    crossTask: { name: 'Mind2Web Cross-Task MRR', unit: '%', better: 'higher' },
    crossWebsite: { name: 'Mind2Web Cross-Website MRR', unit: '%', better: 'higher' },
    crossDomain: { name: 'Mind2Web Cross-Domain MRR', unit: '%', better: 'higher' },
    webArena: { name: 'WebArena Test MRR', unit: '%', better: 'higher' },
  },
  stats: {
    stepAcc: { name: 'Mean step accuracy', unit: '%', better: 'higher' },
    trajAcc: { name: 'Mean trajectory accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find(
      (g) =>
        g[0]?.[0] === 'Model' &&
        g[0]?.[1] === 'Inputs' &&
        g[2]?.[2] === 'MRR' &&
        g.some((r) => /Reference Checklist/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('WebRewardBench Table 8 not found');

    const rows: LeaderboardRow[] = [];
    let mode = 'Reference checklist';
    for (const r of t.slice(3)) {
      const first = (r[0] ?? '').trim();
      if (!first) continue;
      if (/Reference Checklist/i.test(first)) { mode = 'Reference checklist'; continue; }
      if (/Checklist Generation/i.test(first)) { mode = 'Generated checklist'; continue; }
      const inputs = (r[1] ?? '').replace(/\s+/g, ' ').trim();
      const ct = num(r[2]), cw = num(r[5]), cd = num(r[8]), wa = num(r[11]);
      if (ct === undefined || cw === undefined || cd === undefined || wa === undefined) continue;
      const metrics: Record<string, number> = {
        crossTask: ct,
        crossWebsite: cw,
        crossDomain: cd,
        webArena: wa,
      };
      const steps = [num(r[3]), num(r[6]), num(r[9]), num(r[12])];
      if (steps.every((v): v is number => v !== undefined)) {
        metrics.stepAcc = r2((steps[0] + steps[1] + steps[2] + steps[3]) / 4);
      }
      const trajs = [num(r[4]), num(r[7]), num(r[10]), num(r[13])];
      if (trajs.every((v): v is number => v !== undefined)) {
        metrics.trajAcc = r2((trajs[0] + trajs[1] + trajs[2] + trajs[3]) / 4);
      }
      const model = /^Gemini[- ]?2\.5[- ]?flash$/i.test(first)
        ? 'Gemini 2.5 Flash (snapshot unspecified)'
        : first;
      rows.push({
        model,
        setting: `${inputs}, ${mode}`,
        score: r2((ct + cw + cd + wa) / 4),
        metrics,
      });
    }
    return checked(rows, 18);
  },
};

export default board;
