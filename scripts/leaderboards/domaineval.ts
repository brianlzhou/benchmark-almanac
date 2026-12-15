// DomainEval: multi-domain code generation benchmark spanning computation, network, visualization, basic, system, and cryptography.
// Reads data/data_mean.json and the six per-domain JSON files from domaineval.github.io.
// Headline is overall mean pass@1 (%), with pass@5 stored as a stat and the six domain pass@1 scores as parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardUndated } from '../lib/boards/lb-w3-harv-util.ts';

const BASE = 'https://domaineval.github.io/';
const FEED = `${BASE}data/data_mean.json`;
const DOMAINS = ['computation', 'network', 'visualization', 'basic', 'system', 'cryptography'] as const;

interface DomainFile {
  pass_1?: { Model: string; Pass_at_k: number }[];
  pass_5?: { Model: string; Pass_at_k: number }[];
}

const board: Leaderboard = {
  benchmark: 'domaineval',
  url: `${BASE}leaderboard.html`,
  feed: FEED,
  terms: 'Public GitHub Pages leaderboard published by the DomainEval authors.',
  aliases: {
    'CodeLlama-34b-Instruct-hf': 'codellama-34b-instruct',
  },
  parts: {
    computation: { name: 'Computation', group: 'Domain' },
    network: { name: 'Network', group: 'Domain' },
    visualization: { name: 'Visualization', group: 'Domain' },
    basic: { name: 'Basic', group: 'Domain' },
    system: { name: 'System', group: 'Domain' },
    cryptography: { name: 'Cryptography', group: 'Domain' },
  },
  stats: {
    passAt5: { name: 'pass@5', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [mean, ...domFiles] = await Promise.all([
      fetchJson<DomainFile>(FEED),
      ...DOMAINS.map((d) => fetchJson<DomainFile>(`${BASE}data/data_${d}.json`)),
    ]);
    if (!mean.pass_1?.length) throw new Error('DomainEval data_mean.json missing pass_1');
    const pass5Map = new Map<string, number>();
    for (const r of mean.pass_5 ?? []) {
      if (r.Model && Number.isFinite(r.Pass_at_k)) pass5Map.set(r.Model, Math.round(r.Pass_at_k * 10000) / 100);
    }
    const domMaps = DOMAINS.map((_, idx) => {
      const m = new Map<string, number>();
      for (const r of domFiles[idx].pass_1 ?? []) {
        if (r.Model && Number.isFinite(r.Pass_at_k)) m.set(r.Model, Math.round(r.Pass_at_k * 10000) / 100);
      }
      return m;
    });
    const rows: LeaderboardRow[] = [];
    for (const r of mean.pass_1) {
      if (!r.Model || !Number.isFinite(r.Pass_at_k)) continue;
      const metrics: Record<string, number> = {};
      const p5 = pass5Map.get(r.Model);
      if (p5 !== undefined) metrics.passAt5 = p5;
      DOMAINS.forEach((d, idx) => {
        const v = domMaps[idx].get(r.Model);
        if (v !== undefined) metrics[d] = v;
      });
      rows.push({
        model: guardUndated(r.Model),
        score: Math.round(r.Pass_at_k * 10000) / 100,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`DomainEval returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
