// The source reports no overall score. The headline is the plain mean of the 7 parts, computed by this importer.
// MuJoCo Continuous Control Benchmarks (Duan et al., ICML 2016) evaluate reinforcement learning algorithms across
// continuous control tasks averaged over five random seeds. Table 1 reports average episodic return across seven
// standard MuJoCo locomotion tasks (Swimmer, Hopper, 2D Walker, Half-Cheetah, Ant, Simple Humanoid, Full Humanoid).
// Random baseline and CMA-ES (N/A on Full Humanoid) are omitted, leaving 7 complete algorithms.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.mlr.press/v48/duan16.pdf';

const algos = ['REINFORCE', 'TNPG', 'RWR', 'REPS', 'TRPO', 'CEM', 'CMA-ES', 'DDPG'] as const;
const tasks: [string, string, string][] = [
  ['Swimmer*', 'swimmer', 'Swimmer'],
  ['Hopper', 'hopper', 'Hopper'],
  ['2D Walker', 'walker2d', '2D Walker'],
  ['Half-Cheetah', 'halfCheetah', 'Half-Cheetah'],
  ['Ant*', 'ant', 'Ant'],
  ['Simple Humanoid', 'simpleHumanoid', 'Simple Humanoid'],
  ['Full Humanoid', 'fullHumanoid', 'Full Humanoid'],
];

const board: Leaderboard = {
  benchmark: 'mujoco-continuous-control-benchmarks',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v48/duan16.html',
  feed,
  terms: 'Proceedings of Machine Learning Research publishes this paper at https://proceedings.mlr.press/v48/duan16.html.',
  headline: 'The paper reports no overall score, so this is the plain mean of average episodic return across the seven MuJoCo locomotion tasks in Table 1.',
  parts: Object.fromEntries(tasks.map(([, k, name]) => [k, { name, unit: 'score' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 1. Performance of the implemented algorithms')[1]?.split('Except for the hierarchical tasks')[0];
    if (!section?.includes('Half-Cheetah') || !section.includes('Full Humanoid')) {
      throw new Error('Missing MuJoCo Continuous Control Table 1');
    }

    const byAlgo = new Map<string, Record<string, number>>();
    for (const a of algos) byAlgo.set(a, {});

    for (const [label, key] of tasks) {
      const line = section.split('\n').find((l) => l.trimStart().startsWith(label) && l.includes('±'));
      if (!line) throw new Error(`Missing MuJoCo task row: ${label}`);
      const cells = [...line.matchAll(/(?:[−-]?\d+\.\d+|N\/A)\s*±\s*(?:\d+\.\d+|N\/A)/g)].map((m) => m[0].split('±')[0].trim());
      if (cells.length !== 9) throw new Error(`Expected 9 algorithm columns for ${label}, got ${cells.length}`);
      // cells[0] is Random, skip it
      for (let i = 0; i < algos.length; i++) {
        const raw = cells[i + 1];
        if (raw === 'N/A') continue;
        byAlgo.get(algos[i])![key] = Number(raw.replace('−', '-'));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, metrics] of byAlgo) {
      const vals = Object.values(metrics);
      if (vals.length !== tasks.length) continue;
      const score = Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2));
      rows.push({ model, trials: 5, score, metrics });
    }
    return checked(rows, 7);
  },
};

export default board;
