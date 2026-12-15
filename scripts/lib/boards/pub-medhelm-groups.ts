// Versioned MedHELM scenario groups include exact model IDs and resource columns in each run.
// Read the published group score, never a component or a mean computed from a partial set.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { HELM_BUCKET, HELM_TERMS, HELM_ALIASES } from '../../leaderboards/helm-capabilities.ts';
import { fetchJson } from '../util.ts';
import { checked } from './arxiv-span-tables.ts';
import { guardW4Snapshot } from './lb-w4-hf-util.ts';

type Cell = { value: number | string; run_spec_names?: string[]; metadata?: {run_group?: string} };
type Table = { name: string; header: Cell[]; rows: Cell[][]; title: string };
const resources = {
  latency: { name: 'Observed inference time', unit: 'seconds', better: 'lower' as const },
  eval: { name: 'Evaluation instances', unit: 'count' },
  train: { name: 'Training instances', unit: 'count' },
  truncated: { name: 'Truncated fraction', unit: 'score', better: 'lower' as const },
  promptTokens: { name: 'Prompt tokens', unit: 'tokens' },
  outputTokens: { name: 'Output tokens', unit: 'tokens', note: 'Some deployments report zero even for generated output.' },
};
const resourceHeaders = ['Observed inference time (s)', '# eval', '# train', 'truncated', '# prompt tokens', '# output tokens'];
const specField = (s: string, key: string) => s.match(new RegExp('(?:^|[:,])' + key + '=([^,]+)'))?.[1];
function numeric(c: Cell): number {
  if (typeof c?.value !== 'number' || !Number.isFinite(c.value) || c.value < 0) throw new Error('Invalid MedHELM result');
  return c.value;
}

export function medhelmGroup(benchmark: string, group: 'aci_bench' | 'clear', headline: string): Leaderboard {
  const clear = group === 'clear';
  const feed = HELM_BUCKET + '/medhelm/benchmark_output/releases/v4.0.0/groups/' + group + '.json';
  const scoreName = clear ? 'EM' : 'Jury Score';
  const groupStats: NonNullable<Leaderboard['stats']> = { ...resources };
  if (clear) groupStats.eval = { name: 'Mean instances per condition', unit: 'count' };
  const board: Leaderboard = {
    benchmark, feed, url: 'https://crfm.stanford.edu/helm/medhelm/v4.0.0/#/leaderboard/' + group,
    host: 'Stanford MedHELM v4.0.0', terms: HELM_TERMS, headline,
    aliases: { ...HELM_ALIASES, 'llama-3.3-70b-instruct': 'llama-3-3-70b-instruct',
      'gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025', 'gemini-2.0-flash-001': 'gemini-2-0-flash-feb-2025' },
    stats: { ...groupStats },
    async fetch() {
      const [all, ...groups] = await fetchJson<Table[]>(feed);
      const headers = ['Model', scoreName, ...resourceHeaders].join('|');
      if (all.name !== (clear ? 'clear' : 'aci_bench_') || all.header[1]?.metadata?.run_group !== (clear ? 'CLEAR' : 'ACI-Bench') ||
          [all, ...groups].some(t => t.header.map(h => h.value).join('|') !== headers)) {
        throw new Error('Changed MedHELM group ' + group);
      }
      const parts: NonNullable<Leaderboard['parts']> = {};
      const stats: NonNullable<Leaderboard['stats']> = {};
      const rows: LeaderboardRow[] = all.rows.map(row => {
        const specs = row[clear ? 1 : 0].run_spec_names ?? [];
        const spec = specs[0] ?? '';
        const full = specField(spec, 'model');
        const limit = specField(spec, 'num_output_tokens');
        if (!full || specs.length !== (clear ? 13 : 1) || specs.some(s => !s.startsWith(group + ':') ||
            specField(s, 'model') !== full || specField(s, 'num_output_tokens') !== limit ||
            (clear && specField(s, 'max_eval_instances') !== '100'))) throw new Error('Incomplete MedHELM run: ' + row[0].value);
        const id = full.slice(full.indexOf('_') + 1);
        const model = guardW4Snapshot(id === 'deepseek-r1' ? 'DeepSeek R1' : id);
        const metrics: Record<string, number> = {};
        const putResources = (r: Cell[], prefix = '', name = '') => {
          Object.entries(resources).forEach(([key, stat], i) => {
            metrics[prefix + key] = numeric(r[i + 2]);
            if (prefix) stats[prefix + key] = { ...stat, name: name + ' · ' + stat.name };
          });
        };
        putResources(row);
        const score = numeric(row[1]);
        if (metrics.train !== 0) throw new Error('Expected a zero-shot MedHELM run');
        if (!clear && metrics.eval !== 120) throw new Error('Incomplete ACI-Bench test set');
        if (clear) {
          let sum = 0;
          const seen = new Set<string>();
          for (const run of specs) {
            const key = specField(run, 'condition');
            if (!key || !/^[a-z_]+$/.test(key) || seen.has(key)) throw new Error('Missing or duplicate CLEAR condition');
            seen.add(key);
            const matches = groups.flatMap(t => t.rows).filter(r => r[0].run_spec_names?.[0] === run);
            if (matches.length !== 1 || matches[0][0].value !== row[0].value) throw new Error('CLEAR condition join failed: ' + key);
            const label = key[0].toUpperCase() + key.slice(1).replaceAll('_', ' ');
            const em = numeric(matches[0][1]);
            if (em > 1 || numeric(matches[0][3]) < 1 || numeric(matches[0][3]) > 100) throw new Error('Invalid CLEAR fraction');
            sum += em;
            parts[key] = { name: label, group: 'Condition' };
            metrics[key] = em * 100;
            putResources(matches[0], key + '_', label);
          }
          if (Math.abs(sum / 13 - score) > 1e-10) throw new Error('CLEAR group EM disagrees with its 13 conditions');
        }
        return { model, score: score * (clear ? 100 : 1), metrics,
          ...(metrics.outputTokens > 0 ? { tokens: metrics.outputTokens } : {}),
          setting: 'Zero-shot' + (limit ? ', ' + limit + ' output token limit' : '') };
      });
      if (clear) {
        if (Object.keys(parts).length !== 13) throw new Error('Different CLEAR conditions across models');
        board.parts = parts;
      }
      // Native metadata refresh puts fetch-only fields first. Keep the same
      // order during full imports so an unrelated sync does not reorder CLEAR.
      board.stats = { ...stats, ...groupStats };
      if (rows.length !== 13) throw new Error('Unexpected MedHELM v4 model roster');
      return checked(rows, 13);
    },
  };
  return board;
}
