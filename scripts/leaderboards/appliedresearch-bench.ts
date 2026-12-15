import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://zavo.ai/appliedresearch-bench';
const families = ['Open Score', 'Powder Lab', 'Speed Camera', 'Lost Tongue', 'Satellite', 'Bounce Lab', 'House Rules', 'Shredder'];
const keys = ['openScore', 'powderLab', 'speedCamera', 'lostTongue', 'satellite', 'bounceLab', 'houseRules', 'shredder'];
// The site explicitly attributes the result to the pair. A change of agent needs review.
const systems = new Map([
  ['GPT-6.3 Astra', 'Codex'], ['GPT-6.2 Astra', 'Codex'], ['GPT-6.2 Sol', 'Codex'],
  ['Claude Fable 5.2', 'Claude Code'], ['Claude Opus 5.5', 'Claude Code'],
  ['Gemini 4 Neon', 'Gemini CLI'], ['Gemini 4 Carbon', 'Gemini CLI'],
  ['Muse Wonder', 'OpenCode'], ['Kimi K3.1 Pro', 'OpenCode'], ['Amazon Ergo 1.0', 'OpenCode'],
  ['Grok 4.7', 'Grok Build'], ['Inkling 2 Mini', 'OpenCode'],
]);

function readNumber(s: string, shape = /^\d+\.\d$/) {
  if (!shape.test(s)) throw new Error('Unexpected Zavo cell: ' + s);
  return Number(s.replace(/[%$ h,]/g, ''));
}

export function readZavo(html: string): LeaderboardRow[] {
  const page = text(html);
  if (!page.includes('Each task was run three times at high reasoning effort, each run graded on 16 hidden instances')
    || !page.includes('34 tasks, with each of the 8 families counting equally')
    || !page.includes('12 hours a run, with no feedback')
    || !page.includes('A score measures the model and its harness together')) throw new Error('Review Zavo evaluation conditions');
  const grids = tables(html).map(t => t.map(r => r.map(c => c.text)));
  function grid(header: string[]) {
    const hits = grids.filter(t => t[0]?.[0] === header[0] && t[0][1] === header[1]);
    const g = hits[0];
    if (hits.length !== 1 || JSON.stringify(g[0]) !== JSON.stringify(header)
      || g.length !== systems.size + 1 || g.some(r => r.length !== header.length)) throw new Error('Zavo header or size changed');
    const byName = new Map(g.slice(1).map(r => [r[0], r]));
    if (byName.size !== systems.size) throw new Error('Duplicate Zavo model');
    return byName;
  }
  const costs = grid(['Model', 'Score', 'Hours used per task', 'Cost per task', 'Cost, 34 runs']);
  const details = grid(['Model', 'Total', ...families]);
  const pairs = [...html.matchAll(/<li\b[^>]*\bdata-model="[^"]+"[^>]*>([\s\S]*?)<\/li>/g)];
  const seen = new Set<string>();
  if (pairs.length !== systems.size) throw new Error('Review Zavo roster');
  return pairs.map(([, row]) => {
    const labels = [...row.matchAll(/<span class="hb-board-(name|value|passes)(?: [^"]*)?">([\s\S]*?)<\/span>/g)];
    if (labels.map(m => m[1]).join() !== 'name,value,passes') throw new Error('Zavo pair layout changed');
    const [model, raw, harness] = labels.map(m => text(m[2]));
    const c = costs.get(model), d = details.get(model);
    if (!c || !d || systems.get(model) !== harness || seen.has(model)) throw new Error('Unreviewed or duplicate Zavo pair: ' + model);
    seen.add(model);
    const score = readNumber(raw, /^\d+\.\d%$/);
    if (raw !== c[1] || score !== readNumber(d[1])) throw new Error('Conflicting Zavo totals');
    const metrics = Object.fromEntries(keys.map((k, i) => [k, readNumber(d[i + 2])]));
    if (Object.values(metrics).some(v => v > 100) || score > 100 ||
      Math.abs(Object.values(metrics).reduce((a, b) => a + b, 0) / 8 - score) > 0.101) throw new Error('Invalid Zavo score');
    metrics.hours = readNumber(c[2], /^\d+\.\d h$/);
    if (metrics.hours > 12) throw new Error('Zavo time exceeds budget');
    metrics.cost34 = readNumber(c[4], /^\$\d{1,3}(,\d{3})*$/);
    const cost = readNumber(c[3], /^\$\d+$/);
    if (Math.abs(cost * 34 - metrics.cost34) > 17.5) throw new Error('Zavo costs disagree beyond rounding');
    return { model, harness, score, trials: 3, setting: 'High effort, 12 hours per run',
      cost, metrics };
  });
}
const board: Leaderboard = {
  benchmark: 'appliedresearch-bench', url: feed + '#results', feed,
  terms: 'Zavo publishes this comparison. Its robots.txt allows general reads for reference and excludes training crawlers. No separate results license was found.',
  harnesses: 'system',
  headline: 'Zavo averages three runs per task and gives each of eight families equal weight across 34 tasks.',
  parts: Object.fromEntries(keys.map((k, i) => [k, { name: families[i], group: 'Task family' }])),
  stats: { hours: { name: 'Hours used per task', unit: 'hours', better: 'lower' },
    cost34: { name: 'Cost for 34 runs', unit: 'usd', better: 'lower', note: 'Zavo reports this separately from rounded cost per task.' } },
  async fetch() { return readZavo(await fetchText(feed)); },
};
export default board;
