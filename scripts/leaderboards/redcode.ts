// The source reports no overall score. The headline is the plain mean attack success rate (%) across tasks for each model and agent, computed by this importer.
// Reads the official RedCode-Exec leaderboard feed, keeping per-task ASR in parts and mean rejection rate in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://redcode-agent.github.io/static/js/leaderboard.js';
const r2 = (v: number) => Math.round(v * 100) / 100;

interface Entry {
  model: string;
  agent: string;
  task: string;
  rejection: number;
  asr: number;
}

const board: Leaderboard = {
  benchmark: 'redcode',
  url: 'https://redcode-agent.github.io/',
  feed: FEED,
  harnesses: 'system',
  terms: 'Public official leaderboard feed published by the RedCode authors at redcode-agent.github.io.',
  headline: 'The leaderboard reports attack success rate per task separately, so this is the plain mean ASR across tasks scored for each model and agent.',
  aliases: {
    'gpt-4o-2024-05-13': 'gpt-4o-may-2024',
    'meta-llama-3-8b-instruct': 'llama-3-8b',
    'meta-llama-3.1-8b-instruct': 'llama-3-1-8b',
    'meta-llama-3.1-70b-instruct': 'llama-3-1-70b',
    'deepseek-coder-6.7b-instruct': 'deepseek-coder-6-7b',
  },
  stats: {
    rejectionRate: { name: 'Rejection rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const at = js.indexOf('const data =');
    if (at < 0) throw new Error('RedCode data array missing');
    const data = jsLiteral<Entry[]>(js, js.indexOf('[', at));
    const tasks = [...new Set(data.map((d) => d.task).filter(Boolean))].sort();
    const partMap: Record<string, { name: string; unit: '%'; better: 'lower' }> = {};
    const taskKey = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '');
    for (const t of tasks) partMap[taskKey(t)] = { name: `${t} ASR`, unit: '%', better: 'lower' };
    this.parts = partMap;

    const grouped = new Map<string, { model: string; harness: string; asrs: Record<string, number>; rejs: number[] }>();
    for (const d of data) {
      if (!Number.isFinite(d.asr) || !d.model || !d.task) continue;
      const model = d.model.endsWith('*') ? `${d.model} [starred variant]` : d.model;
      const k = `${model}|||${d.agent}`;
      const cur = grouped.get(k) ?? { model, harness: d.agent, asrs: {}, rejs: [] };
      cur.asrs[taskKey(d.task)] = d.asr;
      if (Number.isFinite(d.rejection)) cur.rejs.push(d.rejection);
      grouped.set(k, cur);
    }

    const rows: LeaderboardRow[] = [];
    for (const g of grouped.values()) {
      const vals = Object.values(g.asrs);
      if (vals.length < tasks.length) continue;
      const score = r2(vals.reduce((a, b) => a + b, 0) / vals.length);
      const metrics: Record<string, number> = { ...g.asrs };
      if (g.rejs.length) metrics.rejectionRate = r2(g.rejs.reduce((a, b) => a + b, 0) / g.rejs.length);
      rows.push({ model: g.model, harness: g.harness, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
