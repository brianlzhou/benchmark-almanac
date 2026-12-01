// ImageBench V1: evaluates image generation models across 192 prompts on visual requirement pass rate and aesthetic preference (EPS).
// Discovers the current Next.js chunk from imagebench.ai/imagebench-v1 and reads embedded JSON.parse literals as data (never executing JS).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const PAGE = 'https://imagebench.ai/imagebench-v1';
const ORIGIN = 'https://imagebench.ai';

interface BenchRow {
  slug: string;
  name: string;
  overall?: number;
  pass_rate?: number;
  eps?: number;
  eps_n?: number;
  stats?: {
    pass?: number;
    fail?: number;
    avg_lat?: number;
    min_lat?: number;
    max_lat?: number;
  };
  cat_summary?: Record<string, number>;
}

interface MetaRow {
  slug: string;
  model_size?: { parameter_count_b?: number | null };
  cost?: { benchmark_price_usd?: number | null };
  run?: { completed_at?: string | null };
}

const CATS: [string, string, string][] = [
  ['Text Rendering', 'textRendering', 'Text Rendering'],
  ['Spatial Reasoning', 'spatialReasoning', 'Spatial Reasoning'],
  ['Human realism', 'humanRealism', 'Human Realism'],
  ['Truthfulness', 'truthfulness', 'Truthfulness'],
  ['Professional Studio', 'professionalStudio', 'Professional Studio'],
  ['Graphical design', 'graphicalDesign', 'Graphical Design'],
];

function decodeJsSingleQuotedJson(raw: string): unknown {
  const decoded = raw.replace(/\\(?:x([0-9a-fA-F]{2})|u([0-9a-fA-F]{4})|u\{([0-9a-fA-F]+)\}|([\s\S]))/g, (_, x, u, ub, c) => {
    if (x) return String.fromCharCode(parseInt(x, 16));
    if (u) return String.fromCharCode(parseInt(u, 16));
    if (ub) return String.fromCodePoint(parseInt(ub, 16));
    switch (c) {
      case 'n': return '\n';
      case 'r': return '\r';
      case 't': return '\t';
      case 'b': return '\b';
      case 'f': return '\f';
      case 'v': return '\v';
      case '0': return '\0';
      case '\n': return '';
      default: return c;
    }
  });
  return JSON.parse(decoded);
}

function extractJsonParseLiterals(js: string): unknown[] {
  const out: unknown[] = [];
  const marker = "JSON.parse('";
  let pos = 0;
  while (true) {
    const start = js.indexOf(marker, pos);
    if (start < 0) break;
    let i = start + marker.length;
    while (i < js.length) {
      if (js[i] === '\\') { i += 2; continue; }
      if (js[i] === "'") break;
      i++;
    }
    const raw = js.slice(start + marker.length, i);
    try {
      out.push(decodeJsSingleQuotedJson(raw));
    } catch {
      // skip non-target literals
    }
    pos = i + 1;
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'imagebench-v1',
  url: PAGE,
  feed: `${PAGE} (embedded JSON literals in Next.js chunk)`,
  terms: 'Public ImageBench leaderboard; robots.txt allows /imagebench-v1. Imported with credit and link.',
  aliases: {
    'fal/google/nano-banana-2': 'gemini-3-1-flash-image',
    'fal/microsoft/mai-image-2.5': 'mai-image-2-5',
    'fal/reve/2.1': 'reve-2-1',
    'local/hunyuan-image-3': 'hunyuanimage-3-0',
    'local/qwen-image-2-pro': 'qwen-image-2-0-pro',
    'local/krea-2-turbo': 'krea-2-turbo',
  },
  parts: {
    passRate: { name: 'Pass rate', group: 'Component', unit: '%' },
    eps: { name: 'EPS preference score', group: 'Component', unit: 'score' },
    ...Object.fromEntries(CATS.map(([, k, label]) => [k, { name: label, group: 'Category', unit: '%' }])),
  },
  stats: {
    avgLatencySec: { name: 'Mean generation latency', unit: 'seconds', better: 'lower' },
    minLatencySec: { name: 'Min generation latency', unit: 'seconds', better: 'lower' },
    maxLatencySec: { name: 'Max generation latency', unit: 'seconds', better: 'lower' },
    passedPrompts: { name: 'Passed prompts', unit: 'count', better: 'higher' },
    failedPrompts: { name: 'Failed prompts', unit: 'count', better: 'lower' },
    epsSamples: { name: 'EPS comparisons', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const rawChunks = [...new Set([...html.matchAll(/\/_next\/static\/chunks\/[a-zA-Z0-9_./-]+\.js/g)].map((m) => m[0]))];
    const chunks = [
      ...rawChunks.filter((c) => /\/chunks\/\d+-/.test(c)),
      ...rawChunks.filter((c) => !/\/chunks\/\d+-/.test(c)),
    ];
    let entries: BenchRow[] | undefined;
    let metas: MetaRow[] = [];
    for (const c of chunks) {
      if (c.includes('webpack') || c.includes('polyfills') || c.includes('framework')) continue;
      const js = await fetchText(ORIGIN + c).catch(() => '');
      if (!js.includes('"pass_rate"') || !js.includes('"cat_summary"')) continue;
      for (const literal of extractJsonParseLiterals(js)) {
        const parsed = literal as { J?: BenchRow[]; Jn?: MetaRow[] };
        if (Array.isArray(parsed?.J) && parsed.J.length > 20) entries = parsed.J;
        if (Array.isArray(parsed?.Jn) && parsed.Jn.length > 20) metas = parsed.Jn;
      }
      if (entries) break;
    }
    if (!entries || entries.length < 30) throw new Error('ImageBench V1 embedded leaderboard data missing');
    const metaBySlug = new Map(metas.map((m) => [m.slug, m]));
    const rows: LeaderboardRow[] = [];
    for (const r of entries) {
      if (!r.name || typeof r.overall !== 'number' || !Number.isFinite(r.overall)) continue;
      const meta = metaBySlug.get(r.slug);
      const metrics: Record<string, number> = {};
      if (typeof r.pass_rate === 'number' && Number.isFinite(r.pass_rate)) metrics.passRate = r.pass_rate;
      if (typeof r.eps === 'number' && Number.isFinite(r.eps)) metrics.eps = r.eps;
      for (const [src, key] of CATS) {
        const v = r.cat_summary?.[src];
        if (typeof v === 'number' && Number.isFinite(v)) metrics[key] = v;
      }
      if (typeof r.stats?.avg_lat === 'number' && Number.isFinite(r.stats.avg_lat)) metrics.avgLatencySec = r.stats.avg_lat;
      if (typeof r.stats?.min_lat === 'number' && Number.isFinite(r.stats.min_lat)) metrics.minLatencySec = r.stats.min_lat;
      if (typeof r.stats?.max_lat === 'number' && Number.isFinite(r.stats.max_lat)) metrics.maxLatencySec = r.stats.max_lat;
      if (typeof r.stats?.pass === 'number') metrics.passedPrompts = r.stats.pass;
      if (typeof r.stats?.fail === 'number') metrics.failedPrompts = r.stats.fail;
      if (typeof r.eps_n === 'number') metrics.epsSamples = r.eps_n;
      const price = meta?.cost?.benchmark_price_usd;
      const params = meta?.model_size?.parameter_count_b;
      const modelName = r.name === 'fal/bria/fast' ? 'Bria Fast' : r.name;
      const setting = r.name.startsWith('local/') || r.name.startsWith('gx10/') ? 'local' : undefined;
      rows.push({
        model: modelName,
        setting,
        score: r.overall,
        date: meta?.run?.completed_at?.slice(0, 10) || undefined,
        cost: typeof price === 'number' && Number.isFinite(price) && price > 0 ? price : undefined,
        params: typeof params === 'number' && Number.isFinite(params) && params > 0 ? params : undefined,
        metrics,
      });
    }
    if (rows.length < 30) throw new Error(`ImageBench V1: only ${rows.length} rows`);
    return rows;
  },
};

export default board;
