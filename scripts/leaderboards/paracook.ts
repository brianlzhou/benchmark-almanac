import type { Leaderboard, BoardStat, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { check, checked, equal, num, table } from '../lib/boards/companion-paper.ts';

const feed = 'https://arxiv.org/html/2510.11608v2';
const parts = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const difficulty = Object.values(parts);
const stats: Record<string, BoardStat> = {
  pOCT: { name: 'Penalized order completion time', unit: 'seconds', better: 'lower',
    note: 'Figure 1 labels simulated time in seconds. Failures incur the maximum time. This column requires times at all three difficulties.' },
  nOCT: { name: 'Normalized order completion time', unit: 'score', better: 'lower',
    note: 'The authors report this measure for successful runs on their original scale.' },
  partialTime: { name: 'Penalized time · Easy and Medium only', unit: 'seconds',
    note: 'Table 3 reports this average for Claude Opus 4.1. Table 2 omits it. There is no Hard time.' },
};
for (const [key,d] of Object.entries(parts)) {
  stats[key+'CI'] = { name: d+' success · 95% CI half-width', unit: 'score', note: 'Percentage points after ± in Table 2 or 3.' };
  for (const metric of ['pOCT','nOCT']) {
    stats[metric+d] = { ...stats[metric], name: d+' · '+stats[metric].name,
      note: metric === 'pOCT' ? 'Failures incur the maximum simulated time.' : stats.nOCT.note };
    stats[metric+d+'CI'] = { name: d+' '+metric+' · 95% CI half-width', unit: stats[metric].unit,
      note: 'The number after ± in Table 2 or 3.' };
  }
  stats['pMD'+d] = { name: d+' · Penalized movement distance (tiles)', unit: 'count', better: 'lower',
    note: 'The simulator applies a distance penalty to failures.' };
  stats['AU'+d] = { name: d+' · Agent utilization', unit: '%', better: 'higher',
    note: 'Mean share of active working time.' };
}

// The subscripts are differences from GPT-5 in Table 2 and from direct prompting in Table 3.
function split(value: string) {
  const m = /^(\d+\.\d{2})(?:±(\d+))?(?:[+-]\d+\.\d{2})?$/.exec(value);
  check(m, 'ParaCook cell '+value);
  return { mean: m[1], interval: m[2] };
}

export function parse(html: string) {
  const [head,cols,...direct] = table(html,'S6.T2.2.1',
    '2f0d5d2b2a8cd4e9ee770137847bb59b6c0dc3d4ac9c467d82ad7f4551c94d24',7);
  equal(head,['','Success Rate (SR, %)','Penalized OCT (pOCT)','Normalized OCT (nOCT)'],'ParaCook measures');
  equal(cols,['Model', ...[1,2,3].flatMap(() => [...difficulty,'Avg.'])],'ParaCook fields');
  const [g3,c3,...methods] = table(html,'S7.T3.2.1',
    '26758abb15fb0fe33e708d481e6ef93e74d47dd69cb3f45cadc5c074adb48d37',12);
  equal(g3,['','',...difficulty,'Average'],'ParaCook comparison groups');
  equal(c3,['Model','Method',...[...difficulty,'Average'].flatMap(() => ['SR↑','pOCT↓'])],'ParaCook comparison fields');
  const [g5,c5,...detail] = table(html,'A2.T5.2.1',
    'af89f3b386681af8141c380ca11c2ed4861fac363de9130590141fbe5ecfea43',12);
  equal(g5,['','',...difficulty],'ParaCook detail groups');
  equal(c5,['Model','Method',...difficulty.flatMap(() => ['SR↑','pOCT↓','nOCT↓','pMD↓','AU↑'])],'ParaCook detail fields');
  const rows: LeaderboardRow[] = [];
  for (const [i,r] of direct.entries()) {
    const model = r[0] === 'Gemini-2.5-Pro' ? r[0]+' (snapshot unspecified)' : r[0];
    for (const [m,method] of ['IO','CoT'].entries()) {
      const tag = m === 0 ? [r[0],method] : [method];
      const a = methods[2*i+m], b = detail[2*i+m];
      equal(a.slice(0,tag.length),tag,'ParaCook methods');
      equal(b.slice(0,tag.length),tag,'ParaCook detail identities');
      const cells = a.slice(tag.length), values = b.slice(tag.length);
      equal([r.length,cells.length,values.length],[13,8,15],'ParaCook row widths');
      const metrics: Record<string,number> = {};
      for (const [j,key] of Object.keys(parts).entries()) {
        const d = difficulty[j];
        for (const [t,field] of [key,'pOCT'+d,'nOCT'+d,'pMD'+d,'AU'+d].entries()) {
          const printed = values[5*j+t];
          const measured = t < 2 ? cells[2*j+t] : t === 2 && !m ? r[9+j] : undefined;
          if (!m && t < 2) equal(measured,r[1+4*t+j],'ParaCook IO repeat');
          if (printed === '–') {
            check(t > 0 && (!measured || measured === '–'),'ParaCook missing value');
            continue;
          }
          metrics[field] = num(printed, t === 0 || t === 4 ? 100 : Number.MAX_SAFE_INTEGER);
          if (measured) {
            const { mean,interval } = split(measured);
            equal(mean,printed,'ParaCook mean in Table 5');
            metrics[field+'CI'] = num(interval,Number.MAX_SAFE_INTEGER);
          }
        }
      }
      const score = num(split(cells[6]).mean);
      if (!m) {
        equal(score,num(split(r[4]).mean),'ParaCook overall success');
        if (r[8] !== '–') equal(split(cells[7]).mean,split(r[8]).mean,'ParaCook average time');
        if (r[12] !== '–') metrics.nOCT = num(split(r[12]).mean,Number.MAX_SAFE_INTEGER);
      }
      if (cells[7] !== '–') {
        const partial = r[0] === 'Claude-Opus-4.1';
        check(partial === (metrics.pOCTHard === undefined),'ParaCook time coverage');
        metrics[partial ? 'partialTime' : 'pOCT'] = num(split(cells[7]).mean,Number.MAX_SAFE_INTEGER);
      }
      const setting = m ? 'Centralized planner · chain of thought' : 'Centralized planner · direct I/O';
      rows.push({model,setting,score,metrics});
    }
  }
  return checked(rows,10);
}
const board: Leaderboard = {
  benchmark:'paracook', url:feed+'#S7.T3', feed, static:'paper', parts, stats,
  terms:'The ParaCook authors publish the centralized comparison in Tables 2, 3 and 5 of arXiv 2510.11608v2.',
  headline:'Table 3 gives average success across three difficulty levels for two prompting methods. Success requires every ordered dish to be correct.',
  async fetch() { return parse(await paperHtml(feed)); },
};
export default board;
