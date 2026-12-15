import type { Leaderboard, BoardPart, BoardStat } from './types.ts';
import { fetchJson } from '../lib/util.ts';

interface Agent {
  id: string;
  name: string;
  harness: string;
  open: boolean;
  cat: Record<string, number>;
  catpm: Record<string, number>;
  fam: Record<string, number>;
  fampm: Record<string, number>;
  tok: number[];
  usd: number[];
}
interface Data {
  agents: Agent[];
  cats: { id: string; name: string; families: { id: number; name: string }[] }[];
  tasks: { id: string; title: string; fam: number; s: [string, number, number][] }[];
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
function value(x: number, max = 100) {
  if (!Number.isFinite(x) || x < 0 || x > max) throw new Error('Invalid CAESR value');
  return x;
}
function checkMean(xs: number[], reported: number) {
  // The published category, family and task means are rounded independently.
  if (Math.abs(mean(xs) - reported) > 0.010001) throw new Error('Inconsistent CAESR mean');
}

// Tie each task to the reviewed score column. New agents may join the board.
const labels: Record<string, string[]> = {
  Category: ['Reconstruction', 'Simulation', 'Control', 'Diagnosis'],
  'Task family': [
    'Static Scene Reconstruction',
    'Dynamic Scene Reconstruction',
    'Specification Implementation',
    'Intrinsic Dynamics Modeling',
    'Interaction Modeling',
    'State Evolution Modeling',
    'Online Control',
    'Control Development',
    'Policy-based Control',
    'Passive Diagnosis',
    'Active Diagnosis',
    'Automated Parameter Calibration',
  ],
  Task: [
    'Reconstruct a tabletop scene',
    'Reconstruct a complex object',
    'Reconstruct a furnished room',
    'Reconstruct two people in a fixed pose',
    'Reconstruct an outdoor scene',
    'Reconstruct objects and continuous motion',
    'Reconstruct a ball, block, and domino sequence',
    'Reconstruct hands manipulating a hinged object',
    'Reconstruct two people in motion',
    'Reconstruct a moving traffic scene',
    'Build a rocky trail landscape',
    'Build a furnished workshop',
    'Build a pose-configurable humanoid',
    'Animate a twirling dress from sketches',
    'Reconstruct and rig a galloping horse',
    'Model a plant bending under force',
    'Model a pneumatic motion platform',
    'Model cloth pulled at two points',
    'Model water driven by two pistons',
    'Model a multi-gyroscope assembly',
    'Model rigid-body contact and friction',
    'Model cloth carrying an object',
    'Model chain engagement and tensioning',
    'Model a quadruped towing a cart',
    'Model fluid and floating bodies together',
    'Model compaction after repeated impacts',
    "Model a sheet's bending and twisting history",
    'Model tires with evolving pressure and heat',
    'Model structural deterioration across earthquakes',
    'Model permanent stretching of a thin sheet',
    'Replace a mixer drivetrain',
    'Get a humanoid up from the floor',
    'Reverse a two-trailer truck into a bay',
    'Recover equipment with two mobile robots',
    'Send a ball through three holes',
    'Route and lock a keyed cable',
    'Lift a box onto a shelf',
    'Land an unpowered aircraft',
    'Install a beam with a crane',
    'Pass through two interlocked doors',
    'Reorient a cuboid within a robot hand',
    'Carry a box through a narrow corridor',
    'Dock with a rotating space station',
    'Deliver a suspended load through gates',
    'Drive a tracked robot across difficult terrain',
    'Diagnose a changed workbench',
    'Diagnose a changed sweeping robot',
    'Diagnose an aircraft in shared wind',
    'Diagnose a vehicle on a forest road',
    'Diagnose a pneumatic soft gripper',
    'Diagnose a rod through manipulation',
    'Diagnose a two-arm insertion system',
    'Diagnose a bottle and threaded cap',
    'Diagnose a powered boat from onboard views',
    'Diagnose a rigid object with a robot arm',
    'Calibrate a self-balancing robot',
    'Calibrate humanoid joint drives',
    'Calibrate quadruped foot properties',
    'Calibrate a flexible panel',
    'Calibrate ball–tray contact',
  ],
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
for (const [group, names] of Object.entries(labels)) {
  names.forEach((name, i) => {
    const prefix = group === 'Category' ? 'C' : group === 'Task family' ? 'family' : 'task';
    const key = prefix + (i + 1);
    parts[key] = { name, group, unit: 'score', better: 'higher' };
    stats[key + 'Spread'] = {
      name: name + ' uncertainty',
      unit: 'score',
      note: 'The ± value on the project leaderboard for the two runs.',
    };
    if (group === 'Category') {
      stats[key + 'Cost'] = { name: name + ' cost per run', unit: 'usd', better: 'lower' };
      stats[key + 'Tokens'] = {
        name: name + ' tokens per run',
        unit: 'millions',
        better: 'lower',
        note: 'Includes input, cached input and output tokens.',
      };
    }
  });
}

const board: Leaderboard = {
  benchmark: 'caesr-bench',
  url: 'https://caesr-bench.github.io/#leaderboard',
  feed: 'https://caesr-bench.github.io/data.json',
  terms: 'The CAESR-Bench team publishes aggregate scores in a public JSON file linked from the project page.',
  headline:
    'The leaderboard averages four equally weighted category scores. Each category covers 15 tasks with two runs each. Cost covers one run.',
  harnesses: 'system',
  parts,
  stats,
  async fetch() {
    const { agents, cats, tasks } = await fetchJson<Data>(board.feed);
    const ids = new Set(agents.map((a) => a.id));
    const labels = new Set(agents.map((a) => JSON.stringify([a.name, a.harness])));
    if (
      !agents.length ||
      ids.size !== agents.length ||
      labels.size !== agents.length ||
      cats.length !== 4 ||
      tasks.length !== 60
    )
      throw new Error('Changed CAESR roster or task count');

    function confirm(key: string, name: string) {
      const p = parts[key];
      if (!p || typeof p === 'string' || p.name !== name) throw new Error('Changed CAESR task labels');
    }
    for (const [i, c] of cats.entries()) {
      if (c.id !== 'C' + (i + 1) || c.families.length !== 3) throw new Error('Changed CAESR category order');
      confirm(c.id, c.name);
      for (const [j, f] of c.families.entries()) {
        if (f.id !== 3 * i + j + 1) throw new Error('Changed CAESR family order');
        confirm('family' + f.id, f.name);
      }
    }
    for (const [i, t] of tasks.entries()) {
      const f = Math.floor(i / 5) + 1;
      if (t.fam !== f || t.id !== 'D' + f + '.' + ((i % 5) + 1)) throw new Error('Changed CAESR task order');
      confirm('task' + (i + 1), t.title);
      if (
        t.s.length !== ids.size ||
        new Set(t.s.map((s) => s[0])).size !== ids.size ||
        t.s.some((s) => !ids.has(s[0]))
      )
        throw new Error('Missing or duplicate CAESR result');
    }
    return agents.map((a) => {
      if (
        !a.id ||
        !a.name?.trim() ||
        !a.harness?.trim() ||
        typeof a.open !== 'boolean' ||
        a.usd.length !== 4 ||
        a.tok.length !== 4
      )
        throw new Error('Invalid CAESR agent');
      const metrics: Record<string, number> = {};
      tasks.forEach((t, i) => {
        const [, score, spread] = t.s.find((s) => s[0] === a.id)!;
        metrics['task' + (i + 1)] = value(score);
        metrics['task' + (i + 1) + 'Spread'] = value(spread);
      });
      cats.forEach((c, i) => {
        metrics[c.id] = value(a.cat[c.id]);
        metrics[c.id + 'Spread'] = value(a.catpm[c.id]);
        metrics[c.id + 'Cost'] = value(a.usd[i], Infinity);
        metrics[c.id + 'Tokens'] = value(a.tok[i], Infinity);
        c.families.forEach((f) => {
          const key = 'family' + f.id;
          metrics[key] = value(a.fam[f.id]);
          metrics[key + 'Spread'] = value(a.fampm[f.id]);
          checkMean(
            Array.from({ length: 5 }, (_, j) => metrics['task' + ((f.id - 1) * 5 + j + 1)]),
            metrics[key],
          );
        });
        checkMean(
          c.families.map((f) => metrics['family' + f.id]),
          metrics[c.id],
        );
      });
      // Match the site's displayed values, including its use of rounded category inputs.
      const score = Number(mean(cats.map((c) => metrics[c.id])).toFixed(2));
      const cost = Number(mean(a.usd).toFixed(2));
      return {
        model: a.name,
        harness: a.harness,
        setting: 'High reasoning effort',
        trials: 2,
        open: a.open,
        score,
        cost,
        metrics,
        link: board.url,
      };
    });
  },
};
export default board;
