// The site supplies the exact aggregates and harness versions. The paper's Tables 1
// and 10 identify the reasoning efforts for this specific 303-task evaluation.
// https://github.com/ernie-research/MoMoBench/blob/a0a5318b60310e0f026acea0ef8537bbc78d7511/paper/MoMoBench.pdf
import { createHash } from 'node:crypto';
import { bodyHooks, fetchBytes } from '../lib/util.ts';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

const url = 'https://ernie-research.github.io/MoMoBench/';
const feed = url + 'public_data.json';
// The feed identifies Hy4 as hunyuan-4. Do not infer an ID from a provider slug,
// collapse the two DeepSeek runs, or apply a reviewed effort to a different edition.
const systems = [
  ['GPT-6.2-Astra', 'gpt-6-2-astra', 'xhigh'],
  ['GPT-6.2-Sol', 'gpt-6-2-sol', 'xhigh'],
  ['GPT-6.1-Sol', 'gpt-6-1-sol', 'xhigh'],
  ['Claude Opus 5.5', 'claude-opus-5-5', 'xhigh'],
  ['DeepSeek-V4.1-Flash-1214', 'deepseek-v4-1-flash-1214', 'max'],
  ['MiniMax-M4', 'minimax-m4', 'max'],
  ['Hy4', 'tencent-hy4', 'max'],
  ['DeepSeek-V4.1-Flash-1017', 'deepseek-v4-1-flash-1017', 'max'],
  ['ERNIE-5.5-Flash-Preview', 'ernie-5-5-flash-preview', 'max'],
  ['MiMo-V2.6-Flash', 'mimo-v2-6-flash', 'max'],
  ['GLM-5.3-Flash', 'glm-5-3-flash', 'max'],
  ['Grok-4.7', 'grok-4-7', 'max'],
  ['Kimi-K3', 'kimi-k3', 'default'],
  ['GLM-5.3', 'glm-5-3', 'max'],
  ['Gemini-3.8-Flash', 'gemini-3-8-flash', 'max'],
] as const;
const domains = [
  ['env', '环境与空间', 'Environments & Spaces', 138],
  ['obj', '物件与载具', 'Objects & Vehicles', 93],
  ['char', '角色与生物', 'Characters & Creatures', 72],
] as const;
// These are the JSON keys and paper layer numbers. The site displays L6/L7 as L5/L6.
const layers = { L1: 'Geometry', L2: 'Visual quality', L3: 'Compliance', L4: 'Scene structure', L6: 'Spatial craft', L7: 'Motion and video' };
const defects = { usability: 'Usability', clip: 'Clipping', act: 'Action', zfight: 'Depth or flicker', vquality: 'Video quality', gait: 'Gait', video: 'Video synchronization' };
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
function declare(prefix: string, label: string) {
  stats[prefix + 'rank'] = { name: label + 'Published rank', unit: 'count', better: 'lower' };
  stats[prefix + 'tasks'] = { name: label + 'Tasks', unit: 'count' };
  stats[prefix + 'base'] = { name: label + 'Base score', unit: 'score', better: 'higher' };
  stats[prefix + 'retention'] = { name: label + 'Retention', unit: '%', note: 'Share of base quality retained after defect penalties.' };
  for (const [k, name] of Object.entries(layers)) stats[prefix + k] = { name: label + name, unit: 'score', better: 'higher' };
}
declare('', '');
for (const [key, , name, n] of domains) {
  parts[key] = { name, group: 'Domain', note: 'Final score on ' + n + ' tasks.' };
  declare(key + '_', name + ', ');
}
for (const [k, name] of Object.entries(defects)) {
  stats[k + '_factor'] = { name: name + ' factor', unit: 'score', note: 'Mean multiplier for this defect family. A factor of one leaves the score unchanged.' };
  stats[k + '_clean'] = { name: name + ' clean rate', unit: '%', better: 'higher', note: 'Share of tasks without this defect penalty.' };
}

type Run = {
  id: string; name: string; harness: string; rank: number; n_tasks: number;
  avg_total: number; avg_raw: number; retention: number; layer_avg: Record<string, number>;
};
type Overall = Run & { cat_avg: Record<string, number>; pen_avg: Record<string, number>; pen_clean: Record<string, number> };
type Feed = { stats: unknown; categories: unknown; leaderboard: { overall: Overall[]; by_category: Record<string, Run[]> } };

// Validate only aggregate sections. The same resource contains unrelated examples,
// illustrations and human comparisons that must stay outside the field inventory.
function sorted(_key: string, value: unknown): unknown {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort().map(k => [k, record[k]]));
  }
  return value;
}

const percent = (fraction: number) => Number(String(fraction) + 'e2');

export function momoRows(text: string): LeaderboardRow[] {
  let payload: Feed;
  try { payload = JSON.parse(text); } catch { throw new Error('Invalid MoMoBench JSON'); }
  const { stats, categories, leaderboard } = payload ?? {};
  const aggregate = JSON.stringify({ stats, categories, leaderboard }, sorted);
  // Efforts are from a separately published table, so a new roster, scoring change,
  // harness update or corrected measurement requires a fresh comparison before sync.
  if (createHash('sha256').update(aggregate).digest('hex') !== '731e2a057118dabed45766d0273940c18d34711a12527b41beac583e40d54c73') {
    throw new Error('Review MoMoBench aggregates against the 303-task paper and harness table');
  }
  const rows = leaderboard.overall.map((r, i) => {
    const [label, , effort] = systems[i];
    if (r.name !== label || r.rank !== i + 1 || r.n_tasks !== 303) throw new Error('Review MoMoBench model or task scope');
    const metrics: Record<string, number> = {};
    function collect(prefix: string, item: Run) {
      metrics[prefix + 'rank'] = item.rank;
      metrics[prefix + 'tasks'] = item.n_tasks;
      metrics[prefix + 'base'] = item.avg_raw;
      metrics[prefix + 'retention'] = percent(item.retention);
      for (const k of Object.keys(layers)) metrics[prefix + k] = item.layer_avg[k];
    }
    collect('', r);
    for (const [key, category, , n] of domains) {
      // Each domain has its own rank order. Join by source ID, never by position.
      const sub = leaderboard.by_category[category].find(s => s.id === r.id);
      if (!sub || sub.name !== r.name || sub.harness !== r.harness || sub.n_tasks !== n || sub.avg_total !== r.cat_avg[category]) {
        throw new Error('Inconsistent MoMoBench domain ' + key);
      }
      metrics[key] = sub.avg_total;
      collect(key + '_', sub);
    }
    for (const k of Object.keys(defects)) {
      metrics[k + '_factor'] = r.pen_avg[k];
      metrics[k + '_clean'] = percent(r.pen_clean[k]);
    }
    if (!Object.values(metrics).every(Number.isFinite)) throw new Error('Incomplete MoMoBench measurements');
    return { model: r.name, score: r.avg_total, harness: r.harness, setting: effort + ' effort', metrics, preserveSourceNumbers: true as const };
  });
  for (const hook of bodyHooks) hook(feed, aggregate);
  return rows;
}

const board: Leaderboard = {
  benchmark: 'momobench', url: url + '#leaderboard', feed,
  terms: 'The public project site gives no separate leaderboard terms and returns 404 for robots.txt. This reader keeps only published aggregates.',
  headline: 'Final score after defect penalties on 303 Blender tasks. The authors used five votes from DeepSeek V4.1 Flash 1017 for visual checks.',
  aliases: Object.fromEntries(systems.map(([label, id]) => [label, id])), aliasesOnly: true,
  harnesses: 'system', parts, stats,
  async fetch() {
    const data = await fetchBytes(feed, { redirect: 'error' }, 2, 20_000);
    if (data.byteLength > 2_000_000) throw new Error('Review MoMoBench feed size');
    return momoRows(new TextDecoder('utf-8', { fatal: true }).decode(data));
  },
};
export default board;
