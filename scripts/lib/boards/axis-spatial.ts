// Axis Spatial repeats configurations in chart-models. Each panel uses its own indices.
// Join the "All" panels by configuration slug. The "Open weights" panels are subsets.
import type { LeaderboardRow, Leaderboard } from '../../leaderboards/types.ts';

type Model = { model: string; harness: string; slug: string; url: string };
type Dot = { m: number; v: number; p?: string; pt?: (number | null)[] };
const tokenKeys = ['uncachedInput', 'cachedInput', 'output'];
const costKeys = ['inputCost', 'cachedCost', 'outputCost', 'unsplitCost'];
export const axisStats: NonNullable<Leaderboard['stats']> = {
  uncachedInput: { name: 'Uncached input tokens', unit: 'tokens' },
  cachedInput: { name: 'Cached input tokens', unit: 'tokens' },
  output: { name: 'Output tokens including reasoning', unit: 'tokens' },
  totalTokens: { name: 'Total tokens per task', unit: 'tokens' },
  listedCost: { name: 'Published cost per task including zero prices', unit: 'usd', better: 'lower' },
  inputCost: { name: 'Uncached input cost per task', unit: 'usd' },
  cachedCost: { name: 'Cached input cost per task', unit: 'usd' },
  outputCost: { name: 'Output cost per task', unit: 'usd' },
  unsplitCost: { name: 'Cost without a token breakdown', unit: 'usd' },
  pending: { name: 'Pending attempts', unit: 'count' },
  minimumPendingScore: { name: 'Minimum score with pending attempts', unit: '%' },
  maximumPendingScore: { name: 'Maximum score with pending attempts', unit: '%' },
};

function parts(dot: Dot, keys: string[], out: Record<string, number>) {
  const p = dot.pt;
  if (!p || p.length !== keys.length ||
    p.some(n => n !== null && (!Number.isFinite(n) || n < 0)) ||
    Math.abs(p.reduce<number>((s, n) => s + (n ?? 0), 0) - dot.v) > 1e-6)
    throw new Error('Axis Spatial: inconsistent token or price breakdown');
  p.forEach((v, i) => { if (v !== null) out[keys[i]] = v; });
}

export function axisRows(html: string, id: 'earth-bench' | 'geoagentbench'): LeaderboardRow[] {
  const spec = html.match(/<script[^>]*id="chart-models"[^>]*>([\s\S]*?)<\/script>/);
  if (!spec) throw new Error('Axis Spatial: chart-models missing');
  const models: Model[] = JSON.parse(spec[1]);
  const index = new Map<string, Model>();
  if (!Array.isArray(models) || !models.length) throw new Error('Axis Spatial: missing configurations');
  for (const m of models) {
    const last = index.get(m.slug);
    if (!m.model?.trim() || !m.harness?.trim() || !/^[\w-]+$/.test(m.slug) ||
      m.url !== '/arena/models/' + m.slug ||
      (last && (m.harness !== last.harness || m.model !== last.model)))
      throw new Error('Axis Spatial: inconsistent configuration');
    index.set(m.slug, m);
  }
  function panel(key: string) {
    const mark = '<div class="tabpanel" id="' + id + '-' + key + '-all"';
    const cut = html.split(mark);
    const rows = cut.length === 2 && cut[1].split('<div class="tabpanel"', 1)[0].match(/data-rows='(\[[\s\S]*?\])'/);
    if (!rows) throw new Error('Axis Spatial: missing or repeated panel ' + key);
    const dots: Dot[] = JSON.parse(rows[1].replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
    const result = new Map<string, Dot>();
    for (const r of dots) {
      const m = models[r.m];
      if (!m || !Number.isInteger(r.m) || result.has(m.slug)) throw new Error('Axis Spatial: invalid or duplicate entry');
      if (!Number.isFinite(r.v) || r.v < 0) throw new Error('Axis Spatial: no ' + key + ' for ' + m.slug);
      result.set(m.slug, r);
    }
    return result;
  }
  const scores = panel('score'), costs = panel('cost'), times = panel('time'), tokens = panel('tokens');
  if (scores.size < 90) throw new Error('Axis Spatial: only ' + scores.size + ' scores');
  if (scores.size !== index.size || tokens.size !== scores.size || times.size !== scores.size ||
    costs.size < scores.size * 0.9) throw new Error('Axis Spatial: incomplete panels');
  return Array.from(scores, ([slug, row]) => {
    const m = index.get(slug)!;
    if (row.v > 100) throw new Error('Axis Spatial: invalid score');
    const name = m.model.match(/^(.*?)\s*\(([^()]+)\)$/);
    const metrics: Record<string, number> = {};
    const mins = times.get(slug)!.v, tok = tokens.get(slug)!;
    if (id === 'earth-bench') metrics.latency = mins * 60;
    else metrics.timeMinutes = mins;
    parts(tok, tokenKeys, metrics);
    metrics.totalTokens = tok.v;
    const price = costs.get(slug);
    if (price) {
      parts(price, costKeys, metrics);
      metrics.listedCost = price.v;
    }
    // These are the displayed extremes for outstanding attempts, not confidence intervals.
    if (row.p?.includes('pending')) {
      const range = row.p.match(/range (\d+) to (\d+) while (\d+) attempts? (?:are|is) pending/);
      if (!range || +range[1] > Math.round(row.v) || +range[2] < Math.round(row.v) ||
          +range[2] > 100 || !+range[3]) throw new Error('Axis Spatial: invalid pending range');
      metrics.minimumPendingScore = +range[1];
      metrics.maximumPendingScore = +range[2];
      metrics.pending = +range[3];
    }
    return {
      model: name?.[1] ?? m.model, harness: m.harness,
      setting: id === 'geoagentbench' ? name?.[2].toLowerCase() : name?.[2],
      score: row.v, cost: price?.v, tokens: metrics.output,
      link: new URL(m.url, 'https://www.axisspatial.com').href, metrics,
    };
  });
}
