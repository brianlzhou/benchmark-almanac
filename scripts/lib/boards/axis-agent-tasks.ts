// Axis Spatial publishes a separate protocol summary. These rankings use the score panel.
import { axisStats } from './axis-spatial.ts';
import { tables, type Cell } from '../html.ts';
import type { LeaderboardRow } from '../../leaderboards/types.ts';

export const taskCostStats = {
  listedCost: axisStats.listedCost,
  inputCost: axisStats.inputCost,
  cachedCost: axisStats.cachedCost,
  outputCost: axisStats.outputCost,
  unsplitCost: axisStats.unsplitCost,
};

// GeoBenchX reports only a single unsplit cost for these configurations.
const unsplit = new Set([
  'claude-code-glm-4-7-flash-thinking-on', 'glm-4-7-flash-thinking-on', 'gemma-4-26b-a4b-thinking-on',
  'llama-3-3-70b-non-reasoning', 'qwen-code-qwen-3-6-35b-a3b-reasoning',
  'qwen-code-qwen-3-8-27b-reasoning', 'qwen-3-8-27b-xhigh',
]);

const noCache = new Set([
  'gpt-oss-120b-low', 'mistral-large-3-non-reasoning', 'gpt-oss-120b-high', 'kimi-k3-always-on',
  'llama-3-3-70b-non-reasoning', 'glm-4-7-flash-thinking-on', 'codex-gpt-oss-120b-high',
  'codex-gpt-oss-20b-high', 'qwen-code-qwen-3-8-27b-reasoning', 'claude-code-glm-4-7-flash-thinking-on',
]);

function slug(row: Cell[]) {
  const id = row[0].html.match(/href="\/arena\/models\/([\w-]+)"/)?.[1];
  if (!id) throw new Error('Axis Spatial: missing model link');
  return id;
}

function amount(s: string, kind: 'score' | 'rate' | 'cost' | 'minutes' | 'tokens') {
  const format = {
    score: /^\d+(?:\.\d+)?$/, rate: /^\d+(?:\.\d+)?%$/, cost: /^\$\d+(?:\.\d+)?$/,
    minutes: /^\d+(?:\.\d+)? min$/, tokens: /^\d+(?:\.\d+)?[kM]?$/,
  }[kind];
  if (!format.test(s)) throw new Error('Axis Spatial: invalid ' + kind + ' value ' + s);
  const n = parseFloat(s.replace(/^\$/, '')) * (s.endsWith('k') ? 1e3 : s.endsWith('M') ? 1e6 : 1);
  if (!Number.isFinite(n) || ((kind === 'score' || kind === 'rate') && n > 100))
    throw new Error('Axis Spatial: out of range ' + kind);
  return n;
}

// A quoted $0.00 belongs in the reported metrics even though the main cost field
// only accepts positive amounts. Never fill a missing component with zero.
function addCosts(cells: Cell[], id: string, geo: boolean, metrics: Record<string, number>) {
  const keys = ['inputCost', 'cachedCost', 'outputCost', 'unsplitCost', 'listedCost'];
  let start = 0;
  if (geo && unsplit.has(id) && cells.slice(0, 3).every(c => c.text === 'No data')) start = 3;
  let sum = 0, tolerance = 0;
  for (let i = start; i < keys.length; i++) {
    const s = cells[i].text;
    const value = amount(s, 'cost');
    metrics[keys[i]] = value;
    if (keys[i] !== 'listedCost') sum += value;
    // Each printed component and the total may be rounded by half a last place.
    tolerance += 0.5 * 10 ** -(s.split('.')[1]?.length ?? 0);
  }
  if (Math.abs(sum - metrics.listedCost) > tolerance + Number.EPSILON * Math.max(1, sum) * keys.length)
    throw new Error('Axis Spatial: inconsistent cost breakdown for ' + id);
  return metrics.listedCost;
}

export function axisTaskRows(html: string, name: 'GeoBenchX' | 'InSAR Regional Snow Mapping'): LeaderboardRow[] {
  const geo = name === 'GeoBenchX';
  const all = tables(html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ''));
  const panel = (header: string) => {
    // Both All and Open weights repeat the header. Never replace a full panel with its subset.
    const matches = all.filter(t => t[0]?.map(c => c.text).join('|') === header);
    if (matches.length !== 2 || matches[0].length <= matches[1].length)
      throw new Error('Axis Spatial: missing or ambiguous panels for ' + header);
    const map = (t: Cell[][]) => {
      const rows = new Map<string, Cell[]>(), links = new Set<string>();
      for (const row of t.slice(1)) {
        if (row.length !== t[0].length || !row[0].text || rows.has(row[0].text) || links.has(slug(row)))
          throw new Error('Axis Spatial: invalid width or duplicate configuration in ' + header);
        rows.set(row[0].text, row);
        links.add(slug(row));
      }
      return rows;
    };
    const full = map(matches[0]);
    for (const [key, row] of map(matches[1])) {
      const entire = full.get(key);
      // Pareto membership depends on the selected population.
      if (!entire || slug(entire) !== slug(row) || row.some((c, i) =>
          matches[0][0][i].text !== 'On the Pareto line' && c.text !== entire[i].text))
        throw new Error('Axis Spatial: inconsistent open panel for ' + key);
    }
    return full;
  };
  const metric = name + ' score';
  const scores = panel('Model|Developer|' + metric);
  const timing = panel('Model|Developer|Time per task (min)');
  const costs = panel('Model|' + metric + '|Cost per task (USD)|On the Pareto line');
  const totals = panel('Model|Developer|Uncached input|Cached input|Output|Not split by token type|Total');
  const tokens = panel('Model|Developer|Uncached input|Cached input|Output (reasoning included)|Total');
  const timed = panel('Model|' + metric + '|Time per task (minutes)|On the Pareto line');
  const releases = panel('Model|' + metric + '|Release date');
  const splits = geo ? panel('Model|Total|Solvable tasks|Correct rejection|Impossible tasks answered|Solvable tasks refused') : undefined;
  const summaries = all.filter(t => t[0]?.map(c => c.text).join('|') === 'Configuration|Score');
  if (summaries.length !== 1 || timing.size !== scores.size) throw new Error('Axis Spatial: panel inventory changed');
  const scored = [costs, totals, tokens, timed, releases];
  const result: LeaderboardRow[] = [];
  for (const [key, row] of scores) {
    const id = slug(row), t = timing.get(key), score = row[2].text;
    const match = key.match(/^(.+) \(([^()]+)\), (.+)$/);
    if (!match || !t || !row[1].text || slug(t) !== id || row[1].text !== t[1].text)
      throw new Error('Axis Spatial: inconsistent identity for ' + key);
    if (score === 'No data') {
      // On 2026-12-27 Axis listed these two labels without results. Never skip a scored
      // row or a new kind of placeholder. The sync also checks every previous participant.
      const who = /^Claude (Opus|Sonnet) 5\.6 \(high\), Claude Code$/.exec(key);
      if (!who || id !== 'claude-code-claude-' + who[1].toLowerCase() + '-5-6-high' ||
          row[1].text !== 'Anthropic' || t[2].text !== 'No data' || splits?.has(key) ||
          summaries[0].some(r => r[0]?.text === key) || scored.some(m => m.has(key)))
        throw new Error('Axis Spatial: unexpected unscored configuration ' + key);
      continue;
    }
    const c = costs.get(key), price = totals.get(key), tok = tokens.get(key), point = timed.get(key), release = releases.get(key);
    if (!c || !price || !tok || !point || !release || [c, price, tok, point, release].some(r => slug(r) !== id) ||
        [price, tok].some(r => r[1].text !== row[1].text) || [c, point, release].some(r => r[1].text !== score) ||
        price[6].text !== c[2].text || point[2].text !== t[2].text)
      throw new Error('Axis Spatial: incomplete or inconsistent measurements for ' + key);
    const metrics: Record<string, number> = {};
    if (splits) {
      const s = splits.get(key);
      if (!s || slug(s) !== id || s[1].text !== score) throw new Error('Axis Spatial: inconsistent breakdown for ' + key);
      metrics.solvable = amount(s[2].text, 'score');
      metrics.correctRejection = amount(s[3].text, 'score');
      metrics.impossibleAnswered = amount(s[4].text, 'rate');
      metrics.solvableRefused = amount(s[5].text, 'rate');
    }
    metrics.latency = amount(t[2].text, 'minutes') * 60;
    metrics.uncachedInput = amount(tok[2].text, 'tokens');
    if (tok[3].text !== 'No data' || !geo || !noCache.has(id)) metrics.cachedInput = amount(tok[3].text, 'tokens');
    metrics.output = amount(tok[4].text, 'tokens');
    metrics.totalTokens = amount(tok[5].text, 'tokens');
    const unpriced = geo && id === 'nemotron-3-5-bolt-e4b-reasoning' && c[2].text === 'No data' &&
      c[3].text === 'No data' && price.slice(2).every(cell => cell.text === 'No data');
    const cost = unpriced ? undefined : addCosts(price.slice(2), id, geo, metrics);
    result.push({ model: match[1], setting: match[2], harness: match[3], score: amount(score, 'score'),
      cost, tokens: metrics.output, link: 'https://www.axisspatial.com/arena/models/' + id, metrics });
  }
  if (result.length < (geo ? 107 : 21) || scored.some(m => m.size !== result.length))
    throw new Error('Axis Spatial: incomplete results or orphaned measurements');
  return result;
}
