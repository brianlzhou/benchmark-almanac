// The project publishes a composite Score and a separate stable success
// rate (SR). Keep SR as the existing headline and preserve all four original
// Table 2 rows. The project now lists revised results for those policies.
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const base = 'https://bench2dex.github.io/Bench2Dex-Leaderboard/';
const feed = base + 'assets/data/leaderboard.json';
const paper = 'https://arxiv.org/abs/2609.15726';
const tasks = [
  ['32', 'task2', 'Baking Tray Prep · IIWA7+Sharpa'],
  ['26', 'task3', 'Canned Food Tray Arrangement · IIWA7+Sharpa'],
  ['73', 'task4', 'Jigsaw Puzzle Assembly · IIWA7+Sharpa'],
  ['80', 'task5', 'Gaming Desk Setup · JAKA ZU7+DexHand021'],
  ['61', 'task6', 'Medicine Shoebox Pack · Panda+Orca'],
  ['22', 'task7', 'Tool Box Loading · Panda+Orca'],
  ['64', 'task8', 'Sports Ball Cup Sort · Panda+Allegro'],
  ['67', 'task9', 'Faucet Cup Water Fill · RM65+Revo2'],
  ['24', 'task10', 'Stationery Category Sorting · RM65+Revo2'],
  ['79', 'task11', 'Bimanual Piano Melody · xArm7+Ability'],
  ['03', 'task12', 'Wine Glass Plate Balance · xArm7+Ability'],
  ['09', 'task13', 'Cleaner Box Loading · xArm7+LEAP'],
  ['62', 'task14', 'Shoebox Accessory Pack · xArm7+LEAP'],
  ['51', 'task15', 'Toilet Lid Cleaner Pour · xArm7+LEAP'],
  ['60', 'task16', 'Breadbasket Fast-Food Loading · UR5+RH5DG2'],
  ['07', 'task17', 'Citrus Plate Loading · UR5+RH5DG2'],
  ['34', 'task18', 'Fridge Wine Interhand Pour · UR5+RH5DG2'],
  ['06', 'task19', 'Fruit Bowl Loading · UR5+RH56DFX'],
  ['12', 'task20', 'Screwdriver Box & Hammer · UR5+RH56DFX'],
  ['42', 'task21', 'Trash Disposal · UR5+RH56DFX'],
  ['43', 'task22', 'Fridge Fruit Shelf Sorting · UR5+Shadow'],
  ['76', 'task23', 'Soup Serving · UR5+Shadow'],
  ['08', 'task24', 'Frypan Stand & Pour · UR5+Schunk'],
  ['44', 'task25', 'Microwave Bowl Loading · UR5+Schunk'],
  ['27', 'task26', 'Ball Box Loading · UR5+Wuji'],
  ['21', 'task27', 'Condiment Box Loading · UR5+Wuji'],
];
const channels = ['None', 'Equi.', 'Inv.', 'Full'];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  composite: { name: 'Leaderboard composite score', unit: 'score', better: 'higher', note: '45% of SR plus 45% of LSCR plus ten times efficiency.' },
  lscr: { name: 'Latched stage completion rate (LSCR)', unit: '%', better: 'higher' },
  efficiency: { name: 'Success-conditioned efficiency', unit: 'score', better: 'higher', note: 'Expert steps divided by policy steps, averaged over tasks with successful episodes.' },
  efficiencyTasks: { name: 'Tasks with successful episodes', unit: 'count' },
};
for (const [, key, name] of tasks) {
  parts[key] = { name, group: 'Task', unit: '%', better: 'higher' };
  stats[key + 'Stage'] = { name: name + ' LSCR', unit: '%', better: 'higher' };
  stats[key + 'Efficiency'] = { name: name + ' efficiency', unit: 'score', better: 'higher' };
}
for (const label of channels) {
  const key = label.replace('.', '');
  parts['channel' + key] = { name: label, group: 'Scene profile' };
  stats['stage' + key] = { name: label + ' LSCR', unit: '%', better: 'higher' };
}

// Paper Table 2, in the same task order as above.
const original: [string, number, number[]][] = [
  ['GR00T N1.5 (Bench2Dex training)', 28.3, [10, 12.5, 5, 59.5, 13, 40, 9, 33, 3, 23, 28.5, 47, 40.5, 45, 9, 59, 21, 32.5, 48, 34.5, 1, 3, 54.5, 70.5, 23, 10.5]],
  ['π 0.5 (Bench2Dex training)', 20.3, [7.5, 12, 0, 13.5, 4.5, 45, 6.5, 7, 2, 6.5, 18, 48, 40, 39, 14.5, 8.5, 15, 43.5, 32, 46.5, 0, 0, 40, 44.5, 15, 18.5]],
  ['ACT (Bench2Dex training)', 18, [6, 9.5, 0, 31, 7.5, 20, 2, 7.5, 1.5, 4, 26, 33, 30, 34, 10.5, 51.5, 11, 37, 24.5, 18.5, 0.5, 1, 19, 62.5, 8.5, 10.5]],
  ['DP (Bench2Dex training)', 7.1, [2, 0, 0, 9, 0, 16.5, 0.5, 4, 2, 0.5, 3.5, 9, 9.5, 8.5, 4.5, 22.5, 2.5, 18, 20.5, 14, 0, 0, 14.5, 21, 0, 1]],
];
type Channel = { status: string; episodes: number; successes: number; lscr: number };
type Rate = { status: string; sr: number; lscr: number; efficiency: number | null };
type Task = { channels: Record<string, Channel>; mean: Rate & { efficiencyStatus: string } };
type Policy = {
  model: { id: string; label: string; type: string; usesTactile: boolean; contributor: string; protocolId: string };
  overall: Rate & { taskCount: number; scope: string; efficiencyTaskCount: number;
    channelSr: Record<string, number>; channelLscr: Record<string, number> };
  per_task: Record<string, Task>;
  evaluation: { isTemplate: boolean; logs: { repository: string | null; policyPath: string | null; revision: string | null; status: string } };
};
type Protocol = { id: string; taskIds: string[]; taskSetVersion: string; terminationVersion: string; expertReferenceVersion: string; episodesPerChannel: number };
type Data = {
  schema_version: string; units: Record<string, string>; protocols: Protocol[]; channels: string[]; policies: Policy[];
  tasks: { id: string; name: string; emb: string }[]; embodiments: { id: string; name: string }[];
};
function pct(n: number) {
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('Bench2Dex: invalid rate');
  return n;
}
function efficiency(v: number | null) {
  if (v === null || !Number.isFinite(v) || v <= 0) throw new Error('Bench2Dex: invalid efficiency');
  return v;
}
function close(x: number, y: number, tolerance: number) {
  if (Math.abs(x - y) > tolerance + 1e-9) throw new Error('Bench2Dex: aggregate mismatch');
}
function live(p: Policy): LeaderboardRow {
  const { model: m, overall: o, per_task: byTask, evaluation: e } = p;
  if (!m.id || !m.label || !m.contributor || typeof m.usesTactile !== 'boolean' || m.protocolId !== 'standard' ||
      e.isTemplate !== false || o.status !== 'reported' || o.scope !== 'task-macro' || o.taskCount !== 26 ||
      Object.keys(byTask).length !== 26) throw new Error('Bench2Dex: invalid policy ' + m.id);
  const score = pct(o.sr);
  const metrics: Record<string, number> = {
    lscr: pct(o.lscr), efficiency: efficiency(o.efficiency), efficiencyTasks: o.efficiencyTaskCount,
    composite: Number((0.45 * score + 0.45 * o.lscr + 10 * efficiency(o.efficiency)).toFixed(2)),
  };
  let sr = 0, stage = 0, eff = 0, count = 0;
  for (const [id, key] of tasks) {
    const { mean, channels: fields } = byTask[id];
    if (mean.status !== 'reported' || Object.keys(fields).length !== 4) throw new Error('Bench2Dex: incomplete task');
    let wins = 0, stages = 0;
    for (const c of channels) {
      const x = fields[c];
      if (x.status !== 'reported' || x.episodes !== 50 || !Number.isInteger(x.successes) || x.successes < 0 || x.successes > 50) {
        throw new Error('Bench2Dex: changed episode budget');
      }
      wins += x.successes;
      stages += pct(x.lscr);
    }
    close(pct(mean.sr), wins / 2, 0);
    close(pct(mean.lscr), stages / 4, 0.05);
    sr += metrics[key] = mean.sr;
    stage += metrics[key + 'Stage'] = mean.lscr;
    if (wins > 0 && mean.efficiencyStatus === 'reported') {
      eff += metrics[key + 'Efficiency'] = efficiency(mean.efficiency);
      count++;
    } else if (wins > 0 || mean.efficiencyStatus !== 'no-success' || mean.efficiency !== null) {
      throw new Error('Bench2Dex: unexpected efficiency status');
    }
  }
  close(score, sr / 26, 0.05);
  close(o.lscr, stage / 26, 0.1);
  if (count !== o.efficiencyTaskCount || !count) throw new Error('Bench2Dex: incomplete efficiency data');
  close(metrics.efficiency, eff / count, 0.001);
  for (const label of channels) {
    const key = label.replace('.', '');
    metrics['channel' + key] = pct(o.channelSr[label]);
    metrics['stage' + key] = pct(o.channelLscr[label]);
    const channel = tasks.map(([id]) => byTask[id].channels[label]);
    close(o.channelSr[label], channel.reduce((sum, c) => sum + c.successes, 0) * 2 / 26, 0.05);
    close(o.channelLscr[label], channel.reduce((sum, c) => sum + c.lscr, 0) / 26, 0.05);
  }
  const logs = e.logs;
  let link: string | undefined;
  if (logs.status === 'archived' && logs.repository === 'Bench2Dex/Leaderboard' &&
      logs.revision && /^[a-f0-9]{40}$/.test(logs.revision) && logs.policyPath && /^[A-Za-z0-9_-]+$/.test(logs.policyPath)) {
    link = 'https://huggingface.co/datasets/Bench2Dex/Leaderboard/tree/' + logs.revision + '/' + logs.policyPath;
  }
  const setting = (m.usesTactile ? 'Visuo-tactile' : 'Vision-only') +
    (m.id === 'mora_v0' ? ', checkpoints selected using evaluation success' : '');
  // These are policies trained for Bench2Dex. Avoid crediting a general
  // model with the score of a benchmark-specific trained checkpoint.
  const model = m.id === 'PI05' ? 'π 0.5 (Bench2Dex training)' : m.label;
  return { model, setting, score, submitter: m.contributor, link, metrics };
}

const board: Leaderboard = {
  benchmark: 'bench2dex', url: base, feed, parts, stats,
  terms: 'The authors publish aggregate policy and task scores on the project leaderboard. Original results come from Table 2 of arXiv:2609.15726 (CC BY-NC-ND 4.0).',
  headline: 'Stable success across 26 task and embodiment pairs. Each task averages four scene profiles with 50 episodes each. The original four paper runs and the revised leaderboard results differ. The Agent track and DexMan’s historical rules are separate.',
  async fetch() {
    const d: Data = JSON.parse(await fetchText(feed));
    const g = d.protocols[0];
    if (d.schema_version !== '1.0' || d.channels.join('|') !== channels.join('|') || d.units.sr !== 'percent' ||
        d.units.lscr !== 'percent' || d.units.efficiency !== 'ratio' || d.protocols.length !== 1 || g.id !== 'standard' ||
        g.taskSetVersion !== 'paper-task-set' || g.terminationVersion !== 'paper-stable-success' || g.episodesPerChannel !== 50 ||
        g.expertReferenceVersion !== 'paper-expert-reference' ||
        g.taskIds.join('|') !== tasks.map(([id]) => id).join('|')) throw new Error('Bench2Dex: changed protocol');
    for (const [id, , name] of tasks) {
      const t = d.tasks.find(t => t.id === id);
      const arm = d.embodiments.find(e => e.id === t?.emb);
      if (!t || !arm || t.name + ' · ' + arm.name.replace(' + ', '+') !== name) throw new Error('Bench2Dex: changed task identity');
    }
    if (new Set(d.policies.map(p => p.model.id)).size !== d.policies.length) throw new Error('Bench2Dex: duplicate policy');
    const policies = d.policies.filter(p => p.model.type !== 'Agent' && p.model.id !== 'DexMan');
    // GCWM-DEX reports only task 44 (200 episodes), with no overall score.
    // Omit this exact partial release. A reported total must pass every check in live().
    const complete = policies.filter(p => {
      if (p.model.id !== 'GCWM-DEX' || p.overall.status !== 'not-reported') return true;
      if (createHash('sha256').update(JSON.stringify(p)).digest('hex') !== 'd5274fea39138c4b52c6570aa28acf794ff26886f573db658388d7b4d930ebc2') {
        throw new Error('Bench2Dex: changed partial GCWM-DEX report');
      }
      return false;
    });
    const paperRows = original.map(([model, score, values]) => ({
      model, setting: 'Original paper', score, link: paper,
      metrics: Object.fromEntries(tasks.map(([, k], i) => [k, values[i]])),
    }));
    return checked([...paperRows, ...complete.map(live)], 22);
  },
};
export default board;
