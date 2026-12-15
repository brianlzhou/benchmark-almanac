// Carlos Toledo, environments/blind_spot/README.md lines 262–282, Results, Mean reward, all answered. Only complete 36-task runs qualify.
// Solved by class reports six numerators and denominators. The validity paragraph gives the out-of-box counts.
// eval/run_models.py lines 16–30,62–74 identifies the models, seed and effort. Cross-checked all counts against the 108 records in eval/page.json.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = "https://raw.githubusercontent.com/carlostoledo1891/cert-machine/HEAD/environments/blind_spot/README.md";

const board: Leaderboard = {
  benchmark: "blind-spot",
  url: "https://carlostoledo.co/instruments/blind-spot/",
  feed,
  host: "Carlos Toledo",
  static: 'paper',
  terms: "The author publishes aggregate scores in the public project README and reproduces them on the project site. The importer reads the summary only.",
  headline: "Mean reward over all 36 Blind Spot tasks at seed 2026, with 12 per condition. Correct answers earn one point and false claims lose one. Both included systems answered every task.",
  parts: {
    located: { name: "Located", group: "Mean reward by condition" },
    profile: { name: "Profile", group: "Mean reward by condition" },
    blind: { name: "Blind", group: "Mean reward by condition" },
  },
  stats: {
    solved: { name: "Solved", unit: "count" },
    wrong: { name: "False claims", unit: "count" },
    refused: { name: "Refusals", unit: "count" },
    kills: { name: "Successful distinguishing pairs", unit: "count" },
    outOfBox: { name: "Successful pairs outside the input box", unit: "count" },
    covered: { name: "Covered solved", unit: "count" },
    coveredTasks: { name: "Covered tasks", unit: "count" },
    mint: { name: "Mint only solved", unit: "count" },
    mintTasks: { name: "Mint only tasks", unit: "count" },
    outbox: { name: "Outbox only solved", unit: "count" },
    outboxTasks: { name: "Outbox only tasks", unit: "count" },
    aligned: { name: "Aligned only solved", unit: "count" },
    alignedTasks: { name: "Aligned only tasks", unit: "count" },
    equivalent: { name: "Equivalent solved", unit: "count" },
    equivalentTasks: { name: "Equivalent tasks", unit: "count" },
    identity: { name: "Identity solved", unit: "count" },
    identityTasks: { name: "Identity tasks", unit: "count" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const readme = await fetchText(feed);
    const section = readme.match(/## Results\n([\s\S]+?)### What separates them/)?.[1];
    if (!section?.includes('12 tasks per rung, seed 2026') || !section.includes('refusals excluded from the mean') ||
        !section.includes('| model | `located` | `profile` | `blind` | all answered | solved | wrong | refused |')) {
      throw Error('Missing mixed-task results or changed protocol');
    }
    const markedRows = (s: string) => s.split('\n').filter(l => /^\| (Opus|Sonnet|Haiku) /.test(l))
      .map(l => l.split('|').slice(1,-1).map(c => c.trim().replace(/−/g,'-')));
    const [summary,byClass] = section.split('**Solved by class**');
    const runs = markedRows(summary), counts = markedRows(byClass);
    if (runs.length !== 3 || counts.length !== 3 ||
        !byClass.includes('| model | covered | mint only | outbox only | aligned only | equivalent | identity |')) {
      throw Error('Changed Blind Spot class table');
    }
    const value = (s: string) => {
      if (!/^[+-]?[01]\.\d{3}$/.test(s) || Math.abs(Number(s)) > 1) throw Error('Invalid Blind Spot reward');
      return Number(s);
    };
    const validity = readme.match(/(\d+) of (\d+) \(Sonnet\) and (\d+) of (\d+) \(Haiku\) contained/);
    if (!validity) throw Error('Missing out-of-box diagnostic');
    const rows: LeaderboardRow[] = [];
    for (const [i, cells] of runs.entries()) {
      const [name,located,profile,blind,overall,solved,wrong,refused] = cells;
      if (cells.length !== 8 || counts[i][0] !== name || counts[i].length !== 7 || !/^\d+$/.test(refused)) {
        throw Error('Changed Blind Spot run');
      }
      // The paper excludes refusals from the mean. Opus declined all 12 profile tasks and four others.
      if (refused !== '0') continue;
      const sonnet = name === 'Sonnet 5';
      if ((!sonnet && name !== 'Haiku 4.5') || !/^\d+$/.test(solved) || !/^\d+$/.test(wrong)) {
        throw Error('Recheck model and effort');
      }
      const metrics: Record<string,number> = {
        located: value(located), profile: value(profile), blind: value(blind),
        solved: Number(solved), wrong: Number(wrong), refused: Number(refused),
        outOfBox: Number(validity[sonnet ? 1 : 3]), kills: Number(validity[sonnet ? 2 : 4]),
      };
      let tasks = 0, hits = 0;
      const keys = ['covered','mint','outbox','aligned','equivalent','identity'];
      counts[i].slice(1).forEach((cell,k) => {
        const pair = cell.match(/^(\d+)\/(\d+)$/);
        if (!pair || Number(pair[1]) > Number(pair[2])) throw Error('Invalid solved counts');
        hits += metrics[keys[k]] = Number(pair[1]);
        tasks += metrics[keys[k] + 'Tasks'] = Number(pair[2]);
      });
      if (tasks !== 36 || hits !== metrics.solved) throw Error('Incomplete Blind Spot mixed test');
      rows.push({ model: 'Claude ' + name, score: value(overall), metrics, harness: 'Direct API',
        setting: 'Seed 2026, 6,000 token limit, ' + (sonnet ? 'low effort' : 'no effort parameter') });
    }
    if (rows.length !== 2) throw Error('Recheck complete runs');
    return checkedRows(rows, 2, 'Blind Spot');
  },
};
export default board;
