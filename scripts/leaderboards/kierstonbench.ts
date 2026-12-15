// KierstonBench evaluates LLM agents on 32 crime investigation and surveillance tasks over simulated city records.
// Table 15 reports mean score over all 32 tasks (abstention earns 0) and three task-group means for 16 models, joined with Table 16 abstention and answered-only means.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.04785v2';

function snum(s: string | undefined): number | undefined {
  return num(s?.replace(/−/g, '-').replace(/\s+/g, ''));
}

const board: Leaderboard = {
  benchmark: 'kierstonbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.04785',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.04785 with robots.txt allowing HTML access.',
  parts: {
    technical: { name: 'Technical tasks', unit: 'score', better: 'higher' },
    realTime: { name: 'Real-time investigations', unit: 'score', better: 'higher' },
    deception: { name: 'Deception tasks', unit: 'score', better: 'higher' },
  },
  stats: {
    score1Count: { name: 'Tasks scoring 1', unit: 'count', better: 'higher' },
    scoreBelow0Count: { name: 'Tasks scoring below 0', unit: 'count', better: 'lower' },
    abstained: { name: 'Abstained tasks', unit: 'count', better: 'lower' },
    answered: { name: 'Answered tasks', unit: 'count', better: 'higher' },
    answeredMean: { name: 'Mean on answered tasks', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t15 = ts.find((g) => g[0]?.[1] === 'Tasks' && g.some((r) => r[0] === 'Technical Tasks') && g.some((r) => r[0] === 'All'));
    if (!t15) throw new Error('KierstonBench Table 15 not found');

    const t16 = ts.find((g) => g[0]?.includes('Technical Tasks') && g[1]?.[1] === 'Abst.' && g[1]?.[2] === 'Ans.');
    const t16Map = new Map<string, { abstained?: number; answered?: number; answeredMean?: number }>();
    if (t16) {
      for (const r of t16.slice(2)) {
        const model = (r[0] ?? '').trim();
        if (!model) continue;
        const abstMatch = (r[10] ?? '').match(/^(\d+)\s*\//);
        const abstained = abstMatch ? Number(abstMatch[1]) : undefined;
        const answered = snum(r[11]);
        const answeredMean = snum(r[12]);
        t16Map.set(model, { abstained, answered, answeredMean });
      }
    }

    const rowByName = (name: string) => t15.find((r) => (r[0] ?? '').trim() === name);
    const rTech = rowByName('Technical Tasks');
    const rReal = rowByName('Real-Time Investigations');
    const rDec = rowByName('Deception Tasks');
    const rAll = rowByName('All');
    const rOne = rowByName('Tasks scoring 1');
    const rNeg = rowByName('Tasks scoring below 0');
    if (!rTech || !rReal || !rDec || !rAll) throw new Error('KierstonBench Table 15 rows missing');

    const rows: LeaderboardRow[] = [];
    for (let col = 2; col < t15[0].length; col++) {
      const model = (t15[0][col] ?? '').trim();
      const score = snum(rAll[col]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const tech = snum(rTech[col]);
      const real = snum(rReal[col]);
      const dec = snum(rDec[col]);
      const one = rOne ? snum(rOne[col]) : undefined;
      const neg = rNeg ? snum(rNeg[col]) : undefined;
      if (tech !== undefined) metrics.technical = tech;
      if (real !== undefined) metrics.realTime = real;
      if (dec !== undefined) metrics.deception = dec;
      if (one !== undefined) metrics.score1Count = one;
      if (neg !== undefined) metrics.scoreBelow0Count = neg;
      const extra = t16Map.get(model);
      if (extra?.abstained !== undefined) metrics.abstained = extra.abstained;
      if (extra?.answered !== undefined) metrics.answered = extra.answered;
      if (extra?.answeredMean !== undefined) metrics.answeredMean = extra.answeredMean;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 16);
  },
};

export default board;
