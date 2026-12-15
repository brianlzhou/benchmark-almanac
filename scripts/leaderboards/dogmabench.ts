// DogmaBench (SeekBio): 46 cross-modal biomolecular research tasks in isolated Harbor containers.
// Reads window.DOGMABENCH_DATA from dogmabench.com/data.js (robots.txt allows / with use=reference).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';

const URL = 'https://dogmabench.com/';
const FEED = 'https://dogmabench.com/data.js';

interface TaskResult {
  p?: number;
  sc?: number;
  mod?: string;
  cost?: number;
  out_tok?: number;
}

interface DogmaModel {
  model: string;
  effort?: string;
  harness?: string;
  agent_org?: string;
  tasks: Record<string, TaskResult>;
}

interface DogmaFeed {
  updated?: string;
  active_tasks: { slug: string; modality: string }[];
  models: DogmaModel[];
}

const pct = (n: number, d: number) => Number(((n / d) * 100).toFixed(2));

const board: Leaderboard = {
  benchmark: 'dogmabench',
  url: URL,
  feed: FEED,
  terms: 'SeekBio publishes DogmaBench publicly (Apache-2.0 repository) and dogmabench.com robots.txt allows / for reference use.',
  harnesses: 'system',
  costPer: 'task',
  parts: {
    dna: { name: 'DNA', group: 'Modality', unit: '%' },
    rna: { name: 'RNA', group: 'Modality', unit: '%' },
    protein: { name: 'Protein', group: 'Modality', unit: '%' },
    crossmodal: { name: 'Cross-Modal', group: 'Modality', unit: '%' },
  },
  stats: {
    passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
    gateScore: { name: 'Mean gate score', unit: '%', better: 'higher', note: 'Mean percentage of verification gates passed across active tasks.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const js = await fetchText(FEED);
    const data = jsonAfter<DogmaFeed>(js, 'DOGMABENCH_DATA');
    if (!Array.isArray(data?.active_tasks) || !data.active_tasks.length || !Array.isArray(data?.models)) {
      throw new Error('DogmaBench feed missing active_tasks or models');
    }
    const modTotals = new Map<string, number>();
    for (const t of data.active_tasks) {
      const k = t.modality.toLowerCase();
      modTotals.set(k, (modTotals.get(k) ?? 0) + 1);
    }
    const date = data.updated && /^\d{4}-\d{2}-\d{2}$/.test(data.updated) ? data.updated : undefined;
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      if (!m.model || !m.tasks) continue;
      let passed = 0;
      let scSum = 0;
      let scCount = 0;
      let costSum = 0;
      let costCount = 0;
      let tokSum = 0;
      let tokCount = 0;
      const modPass = new Map<string, number>();
      for (const t of data.active_tasks) {
        const res = m.tasks[t.slug];
        if (!res) continue;
        if (res.p === 1) {
          passed++;
          const mk = t.modality.toLowerCase();
          modPass.set(mk, (modPass.get(mk) ?? 0) + 1);
        }
        if (typeof res.sc === 'number' && Number.isFinite(res.sc)) { scSum += res.sc; scCount++; }
        if (typeof res.cost === 'number' && Number.isFinite(res.cost)) { costSum += res.cost; costCount++; }
        if (typeof res.out_tok === 'number' && Number.isFinite(res.out_tok)) { tokSum += res.out_tok; tokCount++; }
      }
      const metrics: Record<string, number> = { passed };
      if (scCount > 0) metrics.gateScore = Number((scSum / scCount).toFixed(2));
      for (const [mk, total] of modTotals) {
        if (mk === 'dna' || mk === 'rna' || mk === 'protein' || mk === 'crossmodal') {
          metrics[mk] = pct(modPass.get(mk) ?? 0, total);
        }
      }
      rows.push({
        model: m.model.trim(),
        score: pct(passed, data.active_tasks.length),
        ...(m.harness ? { harness: m.harness } : {}),
        ...(m.agent_org ? { agentOrg: m.agent_org } : {}),
        ...(m.effort ? { setting: m.effort } : {}),
        ...(date ? { date } : {}),
        ...(costCount > 0 ? { cost: Number((costSum / costCount).toFixed(4)) } : {}),
        ...(tokCount > 0 ? { tokens: Math.round(tokSum / tokCount) } : {}),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`DogmaBench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
