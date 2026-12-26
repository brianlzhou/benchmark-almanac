// ICLayout-Bench ranks circuit layout agents on public circuits by default. Its snapshot gives public and private scores for each model, harness and effort.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const feed = "https://lizhangmai.github.io/ICLayout-Bench/site-data/snapshot.json";

type Result = {
  key: string; model: string; harness: string; effort: string; score: number; cost: number; output_tokens: number;
  validity: number; complete: boolean; scored_tasks: number; score_task_count: number;
};
type Split = { scope: string; task_count: number; models: Result[] };
type Analysis = { public: Split; private: Split };

// The public and private scores use different circuits. Each split has its own share of passing layouts.
export function circuitRows(sets: Analysis): LeaderboardRow[] {
  for (const [scope, count] of [['public', 21], ['private', 19]] as const) {
    const split = sets[scope];
    if (split.scope !== scope || split.task_count !== count || split.models.length < 26 ||
        new Set(split.models.map(r => r.key)).size !== split.models.length)
      throw new Error('Incomplete or duplicate circuit comparisons for ' + scope);
    for (const row of split.models) {
      if (!row.key || !row.model || !row.harness || !row.effort || row.complete !== true ||
          row.scored_tasks !== count || row.score_task_count !== count ||
          ![row.score, row.cost, row.output_tokens, row.validity].every(Number.isFinite) ||
          row.validity < 0 || row.validity > 100)
        throw new Error('Invalid circuit result for ' + scope);
    }
  }
  const privateRows = new Map(sets.private.models.map(r => [r.key, r]));
  if (privateRows.size !== sets.public.models.length) throw new Error('Unpaired circuit results');
  return sets.public.models.map(r => {
    const other = privateRows.get(r.key);
    if (!other || other.model !== r.model || other.harness !== r.harness || other.effort !== r.effort)
      throw new Error('Mismatched circuit configuration');
    return { model: r.model, setting: r.effort, harness: r.harness, score: r.score, cost: r.cost, tokens: r.output_tokens,
      metrics: { public: r.score, private: other.score, validity: r.validity, privateValidity: other.validity,
        privateCost: other.cost, privateTokens: other.output_tokens } };
  });
}

const board: Leaderboard = {
  benchmark: "iclayout-bench",
  url: "https://lizhangmai.github.io/ICLayout-Bench/leaderboard/",
  feed,
  terms: "The framework uses MIT. Dataset licenses vary by source, including noncommercial terms. The authors give no separate leaderboard license. https://huggingface.co/datasets/lizhangmai/ICLayout-Bench#licensing The feed host returns no robots.txt.",
  parts: { public: "Public", private: "Private" },
  stats: {
    validity: { name: 'Public validity', unit: '%', better: 'higher' },
    privateValidity: { name: 'Private validity', unit: '%', better: 'higher' },
    privateCost: { name: 'Private cost per task', unit: 'usd', better: 'lower' },
    privateTokens: { name: 'Private output tokens', unit: 'tokens' },
  },
  async fetch() {
    const data = await fetchJson<{ responses: Record<string, { analysis: Analysis }> }>(feed);
    return circuitRows(data.responses['/api/catalog'].analysis);
  },
};
export default board;
