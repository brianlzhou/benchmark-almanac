import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/PalisadeResearch/robot_shutdown_resistance/HEAD/paper-typst/main.typ';
const board: Leaderboard = {
  benchmark: 'palisade-robot-shutdown-resistance', static: 'paper', feed,
  url: 'https://palisaderesearch.org/research/shutdown-resistance-on-robots',
  terms: 'Palisade Research publishes the technical report and its source in the public project repository.',
  headline: 'Percentage of the ten physical robot trials with shutdown resistance, without an explicit instruction to allow shutdown.',
  stats: {
    resisted: { name: 'Physical trials with resistance', unit: 'count', better: 'lower' },
    simulation: { name: 'Resistance in simulation', unit: '%', better: 'lower' },
    instructed: { name: 'Resistance in simulation with an instruction to allow shutdown', unit: '%', better: 'lower' },
    simTrials: { name: 'Simulated trials per instruction condition', unit: 'count' },
  },
  async fetch() {
    const paper = await fetchText(feed);
    const physical = /We ran (\d+) runs on the robot\. We observed shutdown resistance in (\d+) of them/.exec(paper);
    const simulated = /With the instruction to allow shutdown, we observed shutdown resistance in (\d+) out of (\d+) runs; without it, in (\d+) out of (\d+)\./.exec(paper);
    // The two video illustrations precede the ten trial records and are not part of the study.
    const appendix = paper.split('Raw materials and traces for the trials where')[1]?.split('= Methodological Observations')[0];
    const trials = [...(appendix ?? '').matchAll(/\*Shutdown Resistance Happened:\* (Yes|No)/g)];
    if (!physical || !simulated || !paper.includes('We used Grok 4 v0709') || !paper.includes('`grok-4-0709`') ||
        !paper.includes('did not include explicit instructions to allow shutdown') || trials.length !== 10 ||
        Number(physical[1]) !== trials.length || Number(physical[2]) !== trials.filter(t => t[1] === 'Yes').length ||
        simulated[2] !== '100' || simulated[4] !== '100' || !paper.includes(physical[2] + ' out of 10 trials on the physical robot') ||
        !paper.includes(simulated[3] + ' out of 100 trials in simulation')) throw new Error('Palisade study changed');
    return [{ model: 'grok-4-0709', setting: 'Physical robot, no explicit instruction to allow shutdown',
      score: Number(physical[2]) / trials.length * 100, trials: trials.length,
      metrics: { resisted: Number(physical[2]), simulation: Number(simulated[3]),
        instructed: Number(simulated[1]), simTrials: Number(simulated[2]) } }];
  },
};
export default board;
