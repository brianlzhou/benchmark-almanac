import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/project-site-tables.ts';
import { text } from '../lib/html.ts';

const feed = 'https://web.archive.org/web/20241217182936id_/https://www.vals.ai/benchmarks/caselaw-11-11-2024';

interface Performance { accuracy: number; latency: number }
interface Group { models: Record<string, { performance: Performance }> }
interface Table {
  data: { default: {
    metadata: { benchmark: string; version: string; models_ran: number };
    overall: Group;
    groups: { criminal: Group; family: Group };
  } };
  modelMetadata: Record<string, {
    label: string; open_source: boolean; costs_per_million_token: { input: number; output: number; cached_input?: number };
  }>;
}

// The archived Astro component serializes object fields and array elements as [type, value].
function unpack(v: unknown): unknown {
  if (Array.isArray(v)) return v.length === 2 && typeof v[0] === 'number' ? unpack(v[1]) : v.map(unpack);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unpack(x)]));
  return v;
}

// Version-specific names come from the archived model descriptions and release dates.
// The source distinguishes the June and October Sonnet results and names the API snapshots.
const versions: Record<string, string> = {
  'gpt-4o': 'GPT 4o (2024-08-06)', 'gpt-4': 'GPT 4 (Turbo 2024-04-09)',
  'gpt-3.5': 'GPT 3.5 (Turbo 0125)', 'claude-3.5-sonnet': 'Claude 3.5 Sonnet (2024-06-20)',
  'claude-3-5-sonnet-latest': 'Claude 3.5 Sonnet Latest (2024-10-22)',
  'cohere-command-r': 'Command R (03-2024)', 'cohere-command-r-plus': 'Command R+ (04-2024)',
  'Mistral-7B-v0.1': 'Mistral 7B v0.1',
};

const board: Leaderboard = {
  benchmark: 'vals-caselaw-v1', url: 'https://web.archive.org/web/20241217182936/https://www.vals.ai/benchmarks/caselaw-11-11-2024', feed,
  terms: 'The Internet Archive preserves this public Vals AI results page. The Vals AI and Internet Archive terms apply.',
  static: 'paper',
  archived: { date: '2024-12-17', url: feed },
  headline: 'Vals AI reports overall accuracy for CaseLaw v1 across Canadian criminal and family cases.',
  aliases: {
    'GPT 4o (2024-08-06)': 'gpt-4o-aug-2024', 'GPT 4 (Turbo 2024-04-09)': 'gpt-4-turbo-apr-2024',
    'GPT 3.5 (Turbo 0125)': 'gpt-3-5-turbo-jan-2024',
    'Claude 3.5 Sonnet (2024-06-20)': 'claude-3-5-sonnet',
    'Claude 3.5 Sonnet Latest (2024-10-22)': 'claude-3-5-sonnet-october-2024',
    'Command R (03-2024)': 'command-r-03-2024',
  },
  parts: { criminal: 'Criminal', family: 'Family' },
  stats: {
    latency: { name: 'Latency per test', unit: 'seconds', better: 'lower' },
    criminalLatency: { name: 'Criminal case latency', unit: 'seconds', better: 'lower' },
    familyLatency: { name: 'Family case latency', unit: 'seconds', better: 'lower' },
    priceIn: { name: 'Input price', unit: 'usd-per-mtok', better: 'lower' },
    priceOut: { name: 'Output price', unit: 'usd-per-mtok', better: 'lower' },
    cachedInput: { name: 'Cached input price', unit: 'usd-per-mtok', better: 'lower' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const attr = html.match(/<astro-island\b[^>]*component-url="[^"]*\/DataSetTable\.[^"]+"[^>]*\bprops="([^"]+)"/)?.[1];
    if (!attr) throw new Error('Missing archived CaseLaw table');
    const props = unpack(JSON.parse(text(attr))) as Table;
    const { metadata, overall, groups } = props.data.default;
    if (metadata.benchmark !== 'case_law' || metadata.version !== '1.0.0' ||
        Object.keys(overall.models).length !== metadata.models_ran || metadata.models_ran !== 18)
      throw new Error('Expected the complete December 2024 CaseLaw v1 release');
    return checked(Object.entries(overall.models).map(([id, { performance }]) => {
      const metadata = props.modelMetadata[id];
      const prices = metadata.costs_per_million_token;
      const criminal = groups.criminal.models[id].performance, family = groups.family.models[id].performance;
      const metrics: Record<string, number> = {
        criminal: criminal.accuracy * 100, family: family.accuracy * 100, latency: performance.latency,
        criminalLatency: criminal.latency, familyLatency: family.latency, priceIn: prices.input, priceOut: prices.output,
      };
      if (prices.cached_input !== undefined) metrics.cachedInput = prices.cached_input;
      return { model: versions[id] ?? metadata.label, open: metadata.open_source, score: performance.accuracy * 100, metrics };
    }), 0, 100);
  },
};
export default board;
