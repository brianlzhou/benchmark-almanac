import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { reviewedDecemberTables, paperValue as number, paperRow } from '../lib/boards/december-485.ts';

const feed = 'https://arxiv.org/html/2612.26252v1';
const tasks = ['Cabinet Gold', 'Valet Tokens', 'Foam Parcel', 'Fruit Basket', 'Cat Litter'];
const parts: Record<string, BoardPart> = {
  targetFree: { name: 'Target-free stop', group: 'Target availability', note: '15 episodes with no target.' },
  targetPresent: { name: 'Target-present success', group: 'Target availability', note: '45 episodes with one or more targets.' },
};
tasks.forEach((name, i) => {
  parts['task' + i] = { name, group: 'All episodes' };
  parts['present' + i] = { name, group: 'Target-present episodes' };
});
const stats: Record<string, BoardStat> = {
  weighted: { name: 'Time-weighted success rate', unit: 'score', better: 'higher' },
  falseDone: { name: 'False completion', unit: '%', better: 'lower' },
  fail: { name: 'Failure', unit: '%', better: 'lower' },
  completion: { name: 'Target completion rate', unit: '%', better: 'higher' },
  presentFalse: { name: 'Target-present false completion', unit: '%', better: 'lower' },
  presentFail: { name: 'Target-present failure', unit: '%', better: 'lower' },
  pass: { name: 'Target-present pass', unit: '%', better: 'higher' },
  pass3: { name: 'Target-present pass@3', unit: '%', better: 'higher' },
  obs: { name: 'Observations per episode', unit: 'count' },
  actions: { name: 'Actions per episode', unit: 'count' },
  cadence: { name: 'Actions per observation', unit: 'score' },
  simulation: { name: 'Simulated time per episode', unit: 'seconds' },
  wall: { name: 'Elapsed time per episode', unit: 'minutes' },
  input: { name: 'Prompt tokens per episode', unit: 'millions' },
  hit: { name: 'Prompt cache hit rate', unit: '%' },
  peak: { name: 'Mean peak context', unit: 'thousands' },
  max: { name: 'Maximum context', unit: 'thousands' },
  cleared: { name: 'Successful episodes', unit: 'count' },
  post: { name: 'Time after clearing targets on successful episodes', unit: 'seconds' },
  postPct: { name: 'Time share after clearing targets', unit: '%' },
};
export default {
  benchmark: 'roborookie', url: feed + '#S5.T3', feed, terms: PAPER_TERMS, static: 'paper',
  parts, stats, measures: { weighted: 'time-weighted' },
  headline: 'Table 3 scores all 60 standard RGB episodes, including 15 with no target. Tables 4 and 5 report separate diagnostic tracks.',
  async fetch(): Promise<LeaderboardRow[]> {
    const get = await reviewedDecemberTables(feed, '0de5daa092e4d29205923f6d77447debf0db84491b74e1271157a2a6a003610b');
    const main = get('S5.T3', '4782dd650815b6a5210e', 8).slice(2);
    const tracks = get('S5.T4', '8f328854dd37f730c790', 8).slice(2);
    const detail = get('S5.T5', '3d6ad5170383980f6800', 19).filter(r => r[0] === 'RGB');
    const checks = get('S5.T6', '593506d5f1de89fe9566', 14).filter(r => r[0] === 'RGB');
    const settings = get('A2.T8', '669f49c97677afb7426c', 7).slice(1);
    const runtime = get('A4.T10', '09b3106c4b2c5e1b7cd3', 19).filter(r => r[0] === 'RGB');
    return main.map((row) => {
      const model = row[1];
      const [, , score, weighted, falseDone, fail, targetFree, targetPresent, completion, presentFalse, presentFail, pass, pass3] = row;
      const rgb = paperRow(tracks, 0, model);
      if ([score, targetPresent, completion, weighted].some((v, i) => v !== rgb[i + 1])) throw new Error('RoboRookie track mismatch');
      const rt = paperRow(runtime, 1, model), c = paperRow(checks, 1, model);
      const prompt = rt[7].match(/^([\d.]+)M \(([\d.]+)%\)$/);
      const post = c[4].match(/^([\d.]+) \(([\d.]+)%\)$/);
      const [peak, max] = rt[9].split(' / ');
      if (!prompt || !post) throw new Error('RoboRookie resource units');
      const metrics: Record<string, number> = {
        weighted: number(weighted), falseDone: number(falseDone), fail: number(fail),
        targetFree: number(targetFree), targetPresent: number(targetPresent), completion: number(completion),
        presentFalse: number(presentFalse), presentFail: number(presentFail), pass: number(pass), pass3: number(pass3),
        obs: number(rt[2]), actions: number(rt[3]), cadence: number(rt[4]), simulation: number(rt[5]), wall: number(rt[6]),
        input: number(prompt[1]), hit: number(prompt[2]), peak: number(peak), max: number(max),
        cleared: number(c[2]), post: number(post[1]), postPct: number(post[2]),
      };
      const rates = paperRow(detail, 1, model);
      tasks.forEach((_, i) => {
        const [all, present] = rates[i + 2].split(' / ');
        metrics['task' + i] = number(all);
        metrics['present' + i] = number(present);
      });
      const reason = paperRow(settings, 0, model)[2];
      return { model, setting: reason === 'Effort = medium' ? 'RGB, medium effort' : 'RGB, native CoT',
        score: number(score), tokens: Math.round(number(rt[8]) * 1000), metrics, trials: 3 };
    });
  },
} satisfies Leaderboard;
