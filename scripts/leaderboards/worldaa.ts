import { existsSync } from 'node:fs';
import type { Leaderboard } from './types.ts';
import { preserveWorldAa, worldAaRows } from '../lib/boards/worldaa.ts';
import { makeResolver } from '../lib/models.ts';
import { dataPath, fetchText, readJson } from '../lib/util.ts';

const home = 'https://worldaa.sii.sh.cn/';
const feed = home + 'legacy/en?full=1';
const board: Leaderboard = {
  benchmark: 'worldaa', url: home + '#leaderboard', feed,
  terms: 'Shanghai Innovation Institute publishes the WorldAA ranking on its website. Its robots.txt permits the homepage and the embedded leaderboard.',
  headline: 'The default Balanced index gives equal weight to Specialization and Versatility. The reader applies the published chart formula before rounding to one decimal place.',
  aliases: {
    'Cosmos 3 Edge 4B': 'cosmos3-edge',
    'Cosmos 3 Nano 16B': 'cosmos3-nano',
    'Cosmos 3 Super 64B': 'cosmos3-super',
    'OpenWAM-α': 'openwam-alpha',
    'Seedance 2.5': 'dreamina-seedance-2-5',
  },
  parts: {
    T1: { name: 'World understanding', group: 'Task' },
    T2: { name: 'World generation and future prediction', group: 'Task' },
    T3: { name: 'Interactive world response', group: 'Task' },
    T4: { name: 'Action inference, planning and application utility', group: 'Task' },
    C1: { name: 'Visual quality', group: 'Capability' },
    C2: { name: 'Condition following', group: 'Capability' },
    C3: { name: 'Static world representation', group: 'Capability' },
    C4: { name: 'Temporal dynamics', group: 'Capability' },
    C5U: { name: 'Physical understanding', group: 'Capability' },
    C5G: { name: 'Physical generation', group: 'Capability' },
    C6: { name: 'Causal and counterfactual reasoning', group: 'Capability' },
    C7: { name: 'Long-term consistency', group: 'Capability' },
    C8: { name: 'Downstream utility', group: 'Capability' },
  },
  stats: {
    specialization: { name: 'Specialization', unit: 'index', better: 'higher', note: 'Weighted score across the benchmarks the model completed.' },
    versatility: { name: 'Versatility', unit: 'index', better: 'higher', note: 'The chart divides the weighted total by the weight of all 24 benchmarks. Three values differ from Figure 6 by 0.1.' },
    measured: { name: 'Benchmarks measured', unit: 'count', note: 'The chart includes models with results on at least four benchmarks.' },
  },
  async fetch() {
    const html = await fetchText(feed, { redirect: 'error' }, 1);
    const rows = worldAaRows(html, await fetchText(home, { redirect: 'error' }, 1));
    const path = dataPath('scores', 'rows', 'w.json');
    if (!existsSync(path)) return rows;
    const aliases = dataPath('board-aliases.json');
    const prior = existsSync(aliases) ? readJson<{ boards: Record<string, Record<string, string>> }>(aliases).boards.worldaa : {};
    const resolve = makeResolver({ ...prior, ...board.aliases });
    return preserveWorldAa(rows, readJson(path), name => resolve(name)?.id);
  },
};
export default board;
