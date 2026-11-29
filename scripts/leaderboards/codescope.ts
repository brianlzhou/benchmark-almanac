// CodeScope: An Execution-based Multilingual Multitask Multidimensional Benchmark (ACL 2024).
// Reads the official leaderboard JSON from the CodeScope project site.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = 'https://haitianliu22.github.io/code-scope-benchmark/static/json/leaderboard.json';

interface CodeScopePayload {
  code?: number;
  data?: {
    model: string;
    organization?: string;
    link?: string;
    understanding?: string | number;
    generation?: string | number;
    overall?: string | number;
  }[];
}

const board: Leaderboard = {
  benchmark: 'codescope',
  url: 'https://haitianliu22.github.io/code-scope-benchmark/',
  feed: FEED,
  terms: 'The CodeScope authors publish the leaderboard JSON on their public project site.',
  headline: 'Overall CodeScope score across code understanding and code generation tasks spanning 43 programming languages.',
  parts: {
    understanding: { name: 'Understanding', group: 'Task family', unit: 'score' },
    generation: { name: 'Generation', group: 'Task family', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const payload = await fetchJson<CodeScopePayload>(FEED);
    const list = payload.data ?? [];
    if (list.length < 5) throw new Error(`CodeScope expected at least 5 models, got ${list.length}`);
    const rows: LeaderboardRow[] = [];
    for (const item of list) {
      const score = Number(item.overall);
      if (!item.model || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      const u = Number(item.understanding);
      const g = Number(item.generation);
      if (Number.isFinite(u)) metrics.understanding = u;
      if (Number.isFinite(g)) metrics.generation = g;
      rows.push({
        model: item.model.trim(),
        score,
        link: item.link && /^https?:\/\//.test(item.link) ? item.link.trim() : undefined,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
