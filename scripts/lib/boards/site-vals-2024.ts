// Vals' retired 2024 editions. Read the archive's unmodified HTML, never the tracking scripts.
// The first dashboard presented only two separate TaxEval modes. These versioned pages have overall scores.
import type { BoardStat, Leaderboard } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { checkedRows, guardFrontierSnapshot } from './lb-w4-webb-snapshot.ts';

type ModelResult = { performance: { accuracy: number; latency: number } };
type Scores = { models: Record<string, ModelResult> };
interface Edition {
  metadata: { benchmark: string; version: string; models_ran: number };
  overall: Scores;
  groups: Record<string, Scores>;
}
interface Model {
  label: string; full_key: string; open_source: boolean; description: string;
  costs_per_million_token: Record<string, number>;
}
type Props = { data: { default: Edition }; modelMetadata: Record<string, Model>; tags: Record<string, string> };
type Options = {
  benchmark: string; name: string; slug: string; capture: string; code: string; total: number;
  groups: Record<string, string>;
};

// Astro encodes primitives and objects as [0, value] and arrays as [1, children].
function decode(value: unknown): unknown {
  if (Array.isArray(value)) {
    if (value[0] === 0) return decode(value[1]);
    if (value[0] === 1 && Array.isArray(value[1])) return value[1].map(decode);
    throw new Error('Unexpected Vals property type');
  }
  if (value && typeof value === 'object') return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, decode(v)]));
  return value;
}
function props<T>(html: string, component: string): T {
  const tag = html.match(/<astro-island\b[^>]*>/g)?.find(s => s.includes('/_astro/' + component + '.'));
  const attr = tag?.match(/\bprops="([^"]+)"/)?.[1];
  if (!attr) throw new Error('Missing Vals ' + component);
  return decode(JSON.parse(attr.replaceAll('&quot;', '"').replaceAll('&#39;', "'")
    .replaceAll('&gt;', '>').replaceAll('&lt;', '<').replaceAll('&amp;', '&'))) as T;
}

const prices: Record<string, [string, string]> = {
  input: ['priceIn', 'Input price'], output: ['priceOut', 'Output price'],
  cached_input: ['priceCached', 'Cached input price'], context_caching: ['priceCache', 'Context caching price'],
  input_below_128k: ['priceInShort', 'Input price below 128k tokens'],
  input_above_128k: ['priceInLong', 'Input price above 128k tokens'],
  output_below_128k: ['priceOutShort', 'Output price below 128k tokens'],
  output_above_128k: ['priceOutLong', 'Output price above 128k tokens'],
  context_caching_below_128k: ['priceCacheShort', 'Context caching price below 128k tokens'],
  context_caching_above_128k: ['priceCacheLong', 'Context caching price above 128k tokens'],
};
function identity(id: string, m: Model): string {
  // Use the explicit full_key for dated checkpoints. A moving endpoint's *current*
  // description does not prove which snapshot ran, especially for the older GPT-4o results.
  if (m.full_key === 'anthropic/claude-3-5-sonnet-20240620') return 'Claude 3.5 Sonnet (June 2024)';
  if (m.full_key === 'anthropic/claude-3-5-sonnet-20241022') return 'Claude 3.5 Sonnet (October 2024)';
  if (m.full_key === 'google/gemini-1.5-pro-001') return 'gemini-1.5-pro-001';
  if (m.full_key === 'cohere/command-r' && m.description.includes('command-r-03-2024')) return 'Command R (03-2024)';
  if (m.full_key === 'cohere/command-r-plus' && m.description.includes('command-r-plus-04-2024')) return 'Command R+ (04-2024)';
  if (id === 'gpt-4' || id === 'gpt-3.5' || id === 'gpt-4o') return guardFrontierSnapshot(m.full_key.split('/')[1]);
  if (id.startsWith('llama-2-') || id.startsWith('llama-3-')) return m.label + ' (reference model)';
  if (id.endsWith('-v0.1')) return id;
  return m.label;
}
// Each Llama 2 reference ID exactly matches the base entry, separate from
// the Chat models. Keep Llama 3 reference weights and Turbo endpoints distinct
// from instruction models for which the catalog uses more general names.
function llamaRun(id: string, m: Model) {
  const ref = /^llama-([23])-(7|8|13|70)b$/.exec(id);
  const turbo = /^llama-3\.1-(8|70|405)b-instruct$/.exec(id);
  if (!ref && !turbo) return {};
  const size = Number(ref ? ref[2] : turbo![1]);
  const reduced = size === 405 ? ' and reduced context' : '';
  const title = ref ? 'Llama ' + ref[1] + ' Reference Model' : 'Llama 3.1 Instruct Turbo';
  const precision = ref ? 'FP16' : 'FP8';
  if (m.description !== title + ', ' + size + 'B parameters with ' + precision + ' quantization' + reduced + '.' ||
      !m.full_key.startsWith('together/')) throw new Error('Unexpected Vals checkpoint ' + id);
  const setting = 'Together, ' + precision + (reduced ? ', reduced context' : '') + (ref ? ', reference model' : '');
  return { setting, params: size };
}
function validate({ accuracy, latency }: ModelResult['performance']) {
  if (!Number.isFinite(accuracy) || accuracy < 0 || accuracy > 1 ||
      !Number.isFinite(latency) || latency < 0) throw new Error('Invalid Vals performance');
}

export function vals2024({ benchmark, name, slug, capture, code, total, groups }: Options): Leaderboard {
  const root = 'https://web.archive.org/web/' + capture;
  const path = '/https://www.vals.ai/benchmarks/' + slug + '-11-11-2024';
  const feed = root + 'id_' + path;
  const stats: Record<string, BoardStat> = {
    latency: { name: 'Latency', unit: 'seconds', better: 'lower' },
    budget: { name: 'Best budget badge', unit: 'count', note: '1 for the model Vals marks as best budget, 0 otherwise.' },
    top: { name: 'Best performing badge', unit: 'count', note: '1 for the model Vals marks as best performing, 0 otherwise.' },
  };
  for (const [key, label] of Object.values(prices)) stats[key] = { name: label, unit: 'usd-per-mtok', better: 'lower' };
  const split = Object.keys(groups).length > 1;
  if (split) for (const [part, label] of Object.entries(groups))
    stats[part + 'Latency'] = { name: label + ' latency', unit: 'seconds', better: 'lower' };

  return {
    benchmark, url: root + path, feed, static: 'paper',
    terms: 'The Internet Archive preserves the public ' + name + ' results published by Vals AI.',
    headline: 'Overall accuracy on ' + name + ' version 1.0.0, from the archived Vals AI results table.',
    aliases: { 'Claude 3.5 Sonnet (June 2024)': 'claude-3-5-sonnet',
      'Claude 3.5 Sonnet (October 2024)': 'claude-3-5-sonnet-october-2024',
      'Llama 2 (7B) (reference model)': 'llama-2-7b',
      'Llama 2 (13B) (reference model)': 'llama-2-13b',
      'Llama 2 (70B) (reference model)': 'llama-2-70b' },
    parts: split ? groups : undefined, stats,
    async fetch() {
      const html = await fetchText(feed);
      const { data, modelMetadata, tags } = props<Props>(html, 'DataSetTable');
      const { metadata, overall, groups: scores } = data.default;
      const scatter = props<{ data: Scores['models'] }>(html, 'ScatterGraph');
      if (metadata.benchmark !== code || metadata.version !== '1.0.0' || metadata.models_ran !== total ||
          Object.keys(overall.models).length !== total || JSON.stringify(overall.models) !== JSON.stringify(scatter.data) ||
          Object.keys(scores).sort().join() !== Object.keys(groups).sort().join() ||
          Object.values(tags).sort().join() !== 'best_budget,best_performing') throw new Error('Changed Vals ' + name + ' edition');
      return checkedRows(Object.entries(overall.models).map(([id, { performance }]) => {
        validate(performance);
        const m = modelMetadata[id];
        if (!m?.label || !m.full_key || typeof m.open_source !== 'boolean') throw new Error('Missing Vals model ' + id);
        const metrics: Record<string, number> = { latency: performance.latency,
          budget: Number(tags[id] === 'best_budget'), top: Number(tags[id] === 'best_performing') };
        for (const [field, value] of Object.entries(m.costs_per_million_token)) {
          if (!(field in prices) || !Number.isFinite(value) || value < 0) throw new Error('Unexpected Vals price');
          metrics[prices[field][0]] = value;
        }
        if (metrics.priceIn == null || metrics.priceOut == null) throw new Error('Missing Vals prices');
        for (const [part, table] of Object.entries(scores)) {
          const result = table.models[id].performance;
          validate(result);
          if (split) {
            metrics[part] = result.accuracy * 100;
            metrics[part + 'Latency'] = result.latency;
          } else if (performance.accuracy !== result.accuracy || performance.latency !== result.latency) {
            throw new Error('The single CorpFin task no longer duplicates the overall result');
          }
        }
        return { model: identity(id, m), ...llamaRun(id, m), open: m.open_source, score: performance.accuracy * 100, metrics };
      }), total, name);
    },
  };
}
