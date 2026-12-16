import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { boundedNumber, publishedGrid, requireTable } from '../lib/boards/published-grid.ts';

const paper = '2612.23635';
const feed = 'https://arxiv.org/html/' + paper;
const arms = [
  ['A0 (No Skill)', 'A0, no skill'], ['B0 (Skill, S{=}0)', 'B0, skill'],
  ['B+S (Scaffold)', 'B+S, scaffold'], ['E-S (Probe Only)', 'E-S, probe only'],
  ['E+S (Probe+Scaf)', 'E+S, probe and scaffold'], ['P+S (Gen. Prof.)', 'P+S, generic profiling'],
  ['B+S+ADAPT', 'B+S+ADAPT, fixed label'],
];

// Brackets give a separate, post-hoc sensitivity analysis without the 300-second limit.
function passes(cell: string, n: number, brackets: boolean) {
  const m = /^(\d+\.\d\d) \((\d+)\)(?: \[(\d+\.\d)\])?$/.exec(cell);
  requireTable(m && !!m[3] === brackets, paper);
  const rate = boundedNumber(m[1]), count = boundedNumber(m[2], n);
  requireTable(Math.abs(100 * count / n - rate) < 0.0051, paper);
  return { rate, count, uncapped: m[3] ? boundedNumber(m[3]) : rate };
}

export default {
  benchmark: 'skillskepticbench', static: 'paper', feed, url: feed + '#S6.T8', terms: PAPER_TERMS,
  harnesses: 'system',
  headline: 'Table VIII reports strict pass rates on the 25 unedited task pairs in Study 3. Each setup ran three times in each environment, with a 300-second limit per episode.',
  parts: {
    applicable: { name: 'Skill applies', unit: '%' },
    inapplicable: { name: 'Skill does not apply', unit: '%' },
  },
  stats: {
    passed: { name: 'Strict passes out of 150', unit: 'count', better: 'higher' },
    passedApp: { name: 'Strict passes with an applicable skill out of 75', unit: 'count', better: 'higher' },
    passedInapp: { name: 'Strict passes with an inapplicable skill out of 75', unit: 'count', better: 'higher' },
    missing: { name: 'Missing answers, inapplicable skill', unit: 'count', better: 'lower' },
    timeouts: { name: 'Timeouts, inapplicable skill', unit: 'count', better: 'lower' },
    wrong: { name: 'Wrong answers, inapplicable skill', unit: 'count', better: 'lower' },
    uncapped: { name: 'Pass rate without the time limit', unit: '%', better: 'higher' },
    uncappedApp: { name: 'Uncapped pass rate, applicable skill', unit: '%', better: 'higher' },
    uncappedInapp: { name: 'Uncapped pass rate, inapplicable skill', unit: '%', better: 'higher' },
    wallApp: { name: 'Time per episode, applicable skill', unit: 'seconds', better: 'lower' },
    wallInapp: { name: 'Time per episode, inapplicable skill', unit: 'seconds', better: 'lower' },
    costApp: { name: 'Cost per episode, applicable skill', unit: 'usd', better: 'lower' },
    costInapp: { name: 'Cost per episode, inapplicable skill', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    const rows = publishedGrid(html, paper, 'S6.T8', 'Confirmatory Study 3 Seven-Arm Pass Rates Across 25 Unedited Tasks', 16, 8);
    requireTable(rows[0].join('|') === 'Model|Arm|E_{app} % (n) [Unb]|E_{inapp} % (n) [Unb]|Comb. % (n) [Unb]|M / T / W|Wall (E_{a}/E_{i})|Cost (E_{a}/E_{i})' &&
      rows[15][0].startsWith('Pooled (') && html.includes('claude-haiku-4-5-20251001') && html.includes('deepseek-v4.1-flash'), paper);
    return rows.slice(1, 15).map(([name, arm, applicable, inapplicable, combined, failures, time, cost], index) => {
      const ds = index < 7;
      const [label, setup] = arms[index % 7];
      requireTable(name === (ds ? 'DeepSeek-v4.1-F' : 'Claude-Haiku-4.5') && arm === label, paper);
      const a = passes(applicable, 75, ds), b = passes(inapplicable, 75, ds), all = passes(combined, 150, ds);
      const events = /^(\d+) \/ (\d+) \/ (\d+)$/.exec(failures);
      const times = /^(\d+\.\d) \/ (\d+\.\d) s$/.exec(time);
      const costs = /^\$(\.\d{3}) \/ \$(\.\d{3})$/.exec(cost);
      requireTable(events && times && costs && a.count + b.count === all.count, paper);
      const [missing, timeouts, wrong] = events.slice(1).map(Number);
      requireTable(missing + timeouts + wrong + b.count === 75, paper);
      return {
        model: ds ? 'DeepSeek-V4.1-Flash' : 'Claude Haiku 4.5',
        harness: 'SkillSkepticBench ' + setup, score: all.rate, trials: 3,
        metrics: {
          applicable: a.rate, inapplicable: b.rate, passed: all.count, passedApp: a.count, passedInapp: b.count,
          missing, timeouts, wrong, uncapped: all.uncapped, uncappedApp: a.uncapped, uncappedInapp: b.uncapped,
          wallApp: Number(times[1]), wallInapp: Number(times[2]), costApp: Number(costs[1]), costInapp: Number(costs[2]),
        },
      };
    });
  },
} satisfies Leaderboard;
