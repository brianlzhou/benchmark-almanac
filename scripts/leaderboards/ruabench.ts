import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { reviewedDecemberTables, paperValue as number, paperRow } from '../lib/boards/december-485.ts';

const feed = 'https://arxiv.org/html/2612.25287v1';
const modes = ['Offline', 'Online slow', 'Online medium', 'Online real-time'];
const bodies = ['Single-arm gripper', 'Dual-arm gripper', 'Single-arm dexterous hand', 'Dual-arm dexterous hand'];
const skills = ['Target selection', 'Precise execution', 'Motion prediction', 'Reactive control', 'Long-horizon planning'];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  success: { name: 'Success rate', unit: '%', better: 'higher' },
  progress: { name: 'Any-time progress', unit: 'score', better: 'higher', note: 'The paper averages progress across the three online modes.' },
};
for (const [key, group, labels] of [['mode', 'Timing', modes], ['robot', 'Embodiment', bodies], ['skill', 'Capability', skills]] as const) {
  labels.forEach((name, i) => {
    const id = key + i;
    parts[id] = { name, group };
    stats[id + 'SR'] = { name: name + ' success rate', unit: '%', better: 'higher' };
    if (key !== 'mode' || i) stats[id + 'AT'] = { name: name + ' any-time progress', unit: 'score', better: 'higher' };
  });
}
modes.forEach((name, i) => {
  stats['wall' + i] = { name: name + ' elapsed time', unit: 'seconds' };
  stats['sim' + i] = { name: name + ' simulated time', unit: 'seconds' };
  stats['tokens' + i] = { name: name + ' tokens per episode', unit: 'thousands', note: 'The paper reports thousands of agent tokens.' };
});
export default {
  benchmark: 'ruabench', url: feed + '#S5.T2', feed, terms: PAPER_TERMS, static: 'paper', parts, stats,
  measures: { success: 'success-rate', progress: 'any-time-progress' },
  headline: 'Tables 2 and 17 report mean subtask scores across all 73 configurations and four timing modes. Table 17 adds the xhigh setting for GPT-6.2 Astra.',
  async fetch(): Promise<LeaderboardRow[]> {
    const get = await reviewedDecemberTables(feed, '6db409e70324d74c76522c22c2573f82acaa139b29f810bd4a1871589c9ffaf8');
    const main = get('S5.T2', 'b232d86c0db768677e32', 8).slice(2);
    const bodies = get('A4.T13', '56bffb5c13e2d03b80c4', 45);
    const duration = get('A4.T14', '3c87e319beb76bda44ec', 45);
    const capability = get('A4.T15', 'a25aa1e6867b13a74bc2', 44);
    const effort = get('A4.T17', 'e910260b6448e138984a', 12);
    const cost = get('A4.T18', '55d5c3f9441d26d759f6', 12);
    const same = (a: string[], b: string[]) => {
      if (a.length !== b.length || a.some((v, i) => number(v) !== number(b[i]))) throw new Error('RUABench aggregate mismatch');
    };
    function assemble(model: string, setting: string | undefined, row: string[], time: string[], robots: string[][], tasks: string[][]) {
      const metrics: Record<string, number> = { success: number(row[12]), progress: number(row[14]) };
      for (const [i, col] of [1, 3, 6, 9].entries()) {
        metrics['mode' + i + 'SR'] = number(row[col]);
        metrics['mode' + i] = number(row[col + 1]);
        if (i) metrics['mode' + i + 'AT'] = number(row[col + 2]);
        metrics['wall' + i] = number(time[1 + i * 3]);
        metrics['sim' + i] = number(time[2 + i * 3]);
        metrics['tokens' + i] = number(time[3 + i * 3]);
      }
      for (const [label, group] of [['robot', robots], ['skill', tasks]] as const) {
        group.forEach((r, i) => {
          metrics[label + i] = number(r[13]);
          metrics[label + i + 'SR'] = number(r[12]);
          metrics[label + i + 'AT'] = number(r[14]);
        });
      }
      return { model, setting, score: number(row[13]), metrics };
    }
    // Tables 13 and 14 also include policies that did not finish all embodiments.
    // Only the six systems with Overall rows are eligible for the main comparison.
    const rows = main.map(([model, ...values]) => {
      const row = paperRow(bodies.slice(39), 0, model);
      const time = paperRow(duration.slice(39), 0, model);
      same(values, [1, 2, 3, 4, 6, 7, 9, 10, 12, 13].map(i => row[i]));
      same(row.slice(1), paperRow(capability.slice(38), 0, model).slice(1));
      const low = model === 'GPT-6.2 Astra';
      if (low) {
        same(row.slice(1), effort[10].slice(1));
        same(time.slice(1), cost[10].slice(1));
      }
      return assemble(model, low ? 'low' : undefined, row, time,
        [3, 13, 23, 32].map(i => paperRow(bodies.slice(i, i + 6), 0, model)),
        [3, 10, 17, 24, 31].map(i => paperRow(capability.slice(i, i + 6), 0, model)));
    });
    // The extra effort row has no capability breakdown. The matched low row is already above.
    rows.push(assemble('GPT-6.2 Astra', 'xhigh', effort[11], cost[11], [3, 5, 7, 9].map(i => effort[i]), []));
    return rows;
  },
} satisfies Leaderboard;
