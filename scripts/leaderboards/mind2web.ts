// Mind2Web evaluates generalist web agents on over 2,000 crowdsourced tasks across 137 real websites in Cross-Task, Cross-Website, and Cross-Domain splits.
// Reads Table 2 from the Mind2Web arXiv HTML paper, reporting the unweighted mean Step Success Rate (Step SR %) across the three generalization splits.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.06070';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'mind2web',
  url: 'https://arxiv.org/abs/2306.06070',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Step Success Rate (Step SR %) across Cross-Task, Cross-Website, and Cross-Domain splits from Table 2, with mean Element Accuracy, Operation F1, and Task SR in stats.',
  parts: {
    crossTask: 'Cross-Task Step SR',
    crossWebsite: 'Cross-Website Step SR',
    crossDomain: 'Cross-Domain Step SR',
  },
  stats: {
    eleAcc: { name: 'Mean Element Accuracy', unit: '%', better: 'higher' },
    opF1: { name: 'Mean Operation F1', unit: '%', better: 'higher' },
    taskSr: { name: 'Mean Task Success Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find(
      (t) => t[0]?.includes('Cross-Task') && t[0]?.includes('Cross-Website') && t[0]?.includes('Cross-Domain') && t[1]?.includes('Step SR'),
    );
    if (!table) throw new Error('Mind2Web Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const raw = (r[0] ?? '').replace(/[∗*]/g, '').trim();
      if (!raw || /^(?:Classification|MindAct)$/i.test(raw)) continue;
      const isMindAct = /^w\/\s*/i.test(raw);
      const model = raw.replace(/^w\/\s*/i, '').trim();
      const ct = num(r[3]);
      const cw = num(r[7]);
      const cd = num(r[11]);
      if (!model || ct === undefined || cw === undefined || cd === undefined) continue;
      const metrics: Record<string, number> = {
        crossTask: ct,
        crossWebsite: cw,
        crossDomain: cd,
      };
      const eles = [num(r[1]), num(r[5]), num(r[9])].filter((x): x is number => x !== undefined);
      const ops = [num(r[2]), num(r[6]), num(r[10])].filter((x): x is number => x !== undefined);
      const srs = [num(r[4]), num(r[8]), num(r[12])].filter((x): x is number => x !== undefined);
      if (eles.length === 3) metrics.eleAcc = r2((eles[0] + eles[1] + eles[2]) / 3);
      if (ops.length === 3) metrics.opF1 = r2((ops[0] + ops[1] + ops[2]) / 3);
      if (srs.length === 3) metrics.taskSr = r2((srs[0] + srs[1] + srs[2]) / 3);
      rows.push({
        model,
        ...(isMindAct ? { harness: 'MindAct' } : {}),
        score: r2((ct + cw + cd) / 3),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
