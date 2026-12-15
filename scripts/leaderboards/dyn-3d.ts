// The main table reports accuracy at eight frames per video. Two further tables
// report ablations on Dyn-3D. The other results use a separate test, VSI-Bench.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables } from '../lib/boards/np-r2-tables.ts';

const feed = 'https://inkmind-ai.github.io/Dyn-3D/';
const columns = ['Kinematic', 'Spatial', 'Trajectory', 'Overall'];
const keys = ['kinematic', 'spatial', 'trajectory', 'overall'];
const backbones = ['InternVL-3.5-8B', 'Qwen3-VL-8B-Instruct'];
const tuned = backbones.map(s => s + ' + TempoVista');

function cell(s: string, enhanced = false) {
  const m = /^(\d+\.\d+)(?: \(\+(\d+\.\d+)\))?$/.exec(s);
  if (!m || Boolean(m[2]) !== enhanced || Number(m[1]) > 100) throw new Error('Dyn-3D: invalid accuracy ' + s);
  return { score: Number(m[1]), gain: m[2] ? Number(m[2]) : undefined };
}

const board: Leaderboard = {
  benchmark: 'dyn-3d', static: 'paper', url: feed, feed,
  terms: 'InkMind-AI publishes the Dyn-3D results and ablations on the project page and in arXiv:2609.01059.',
  aliases: {
    'GPT-4o': 'gpt-4o-may-2024',
    'Qwen2.5-VL-7B-Instruct': 'qwen2-5-vl-7b',
    'LLaVA-Video': 'llava-video-7b-qwen2',
  },
  parts: {
    kinematic: { name: 'Kinematic', group: 'Category' },
    spatial: { name: 'Spatial', group: 'Category' },
    trajectory: { name: 'Trajectory', group: 'Category' },
  },
  stats: {
    ...Object.fromEntries(columns.map((c, i) => [keys[i] + 'Gain', {
      name: c + ' gain', unit: 'score', better: 'higher',
      note: 'TempoVista improvement over the corresponding base model in percentage points.',
    }])),
    sftOnly: { name: 'SFT only', unit: '%', better: 'higher', note: 'Training ablation on the same backbone.' },
    baseGspo: { name: 'Base GSPO', unit: '%', better: 'higher', note: 'Training ablation on the same backbone.' },
    uniform: { name: 'Uniform sampling', unit: '%', better: 'higher', note: 'Sampling ablation under non-linear trajectories.' },
    flowProxy: { name: 'Flow proxy', unit: '%', better: 'higher', note: 'Sampling ablation under non-linear trajectories.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const tables = parseHtmlTables(await fetchText(feed));
    const read = (headers: string[]) => {
      const found = tables.filter(t => t[0].join('|') === headers.join('|'));
      if (found.length !== 1) throw new Error('Dyn-3D: unexpected table ' + headers[0]);
      return found[0].slice(1);
    };
    const ablation = (head: string[], expected: string[]) => {
      const results = read(head);
      if (results.some(r => r.length !== 3) || results.map(r => r[0]).join('|') !== expected.join('|')) {
        throw new Error('Dyn-3D: unexpected ablation');
      }
      return results.map(r => r.slice(1).map(s => cell(s).score));
    };
    const train = ablation(['Training Strategy', ...backbones], ['Base model', 'SFT Only', 'Base GSPO', 'Kinematic-GSPO (Ours)']);
    const sample = ablation(['Sampling Strategy', ...tuned], ['Uniform', 'Flow Proxy', 'Oracle SE(3) FPS']);
    const rows = new Map<string, LeaderboardRow>();
    let open: boolean | undefined;
    for (const r of read(['Model', ...columns])) {
      const model = r[0];
      if (r.length === 1 && ['Proprietary Models', 'Open-Source Models'].includes(model)) {
        open = model === 'Open-Source Models';
        continue;
      }
      if (!model || r.length !== 5 || open === undefined || rows.has(model)) throw new Error('Dyn-3D: bad model row');
      const j = tuned.indexOf(model);
      const values = r.slice(1).map(s => cell(s, j >= 0));
      const metrics: Record<string, number> = Object.fromEntries(keys.slice(0, 3).map((k, i) => [k, values[i].score]));
      if (j >= 0) {
        const base = rows.get(backbones[j]);
        if (!base || train[0][j] !== base.score || train[3][j] !== values[3].score || sample[2][j] !== values[3].score) {
          throw new Error('Dyn-3D: ablations disagree with the main experiment');
        }
        values.forEach(({ score, gain }, i) => {
          const before = i === 3 ? base.score : base.metrics![keys[i]];
          if (gain === undefined || Math.abs(score - before - gain) > 1e-6) throw new Error('Dyn-3D: inconsistent gain');
          metrics[keys[i] + 'Gain'] = gain;
        });
        Object.assign(metrics, { sftOnly: train[1][j], baseGspo: train[2][j], uniform: sample[0][j], flowProxy: sample[1][j] });
      }
      rows.set(model, { model, score: values[3].score, open, metrics });
    }
    if (rows.size < 10 || !tuned.every(k => rows.has(k))) throw new Error('Dyn-3D: incomplete results');
    return [...rows.values()];
  },
};
export default board;
