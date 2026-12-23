import type { Leaderboard, LeaderboardRow } from './types.ts';
import { jsonAt, nextFlight, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://www.withplayground.ai/leaderboard/benchmarks/ember-0';
const parts = {
  plush: 'Plush', marker: 'Marker', stickyNote: 'Sticky note', ball: 'Ball', legos: 'Legos',
  blocks: 'Blocks', cereal: 'Cereal', tableware: 'Tableware', sweep: 'Sweep', tshirt: 'T-shirt',
  chip: 'Chip', tongs: 'Tongs', write: 'Write', knot: 'Knot', mug: 'Mug', bottle: 'Bottle',
};
const models = new Map([
  ['GPT-6.3 Astra', 'OpenAI'], ['GPT-6.2 Astra', 'OpenAI'], ['GPT-6 Astra', 'OpenAI'],
  ['GPT-6.1 Sol', 'OpenAI'], ['Claude Fable 5.2', 'Anthropic'], ['Claude Opus 5.5', 'Anthropic'],
  ['Ora', 'Amazon'], ['Claude Fable 5.1', 'Anthropic'], ['Gemini 4 Argon', 'Google'],
  ['Muse Wonder 1.0', 'Meta'], ['Gemini Robotics ER 2 Preview', 'Google'], ['Grok 4.7', 'xAI'],
]);
type Entry = {
  name: string; model: string; org: string; v: number[]; time: number;
  cost: number; costEst: boolean; timeEst: boolean;
};
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Review Ember-0 ' + field);
}

export function readEmber0(html: string): LeaderboardRow[] {
  const page = text(html);
  check([
    'Tasks 16 30 attempts each Models tested 12', 'Time limit 30 min per attempt.',
    'XDOF runs every trial on its own stations', 'I2RT YAM (two-arm), six stations',
    "Coding agents only, in XDOF's harness at high reasoning effort.",
    'XDOF excludes invalidated takes, leaving 449 to 480 scored runs per model.',
    'Time per attempt Published or measured for 12 of 12 models.',
    'Cost per attempt Published for 11 of 12 models.',
    'Estimated otherwise: one H100 at $3.29 per hour', 'Leaderboard Entries 12 Top score',
    "Success rate (%), the mean of the 16 tasks with equal weight, 30 trials per task before XDOF's exclusions.",
    '# Model Overall ↓ Plush ↓ Marker ↓ Sticky note ↓ Cost / task ↓ Time / task ↓',
  ].every(s => page.includes(s)), 'scope or units');

  // Playground exposes all 16 rates in the public table data. The initial HTML displays the first three.
  const flight = nextFlight(html);
  const marker = '{"rows":[';
  const at = flight.indexOf(marker);
  check(at >= 0 && at === flight.lastIndexOf(marker), 'table payload');
  const data = jsonAt<{ rows: Entry[]; cols: string[] }>(flight, at);
  const anchors = [...html.matchAll(/<a\b(?=[^>]*\brole="row")[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  check(JSON.stringify(data.cols) === JSON.stringify(['Overall', ...Object.values(parts)]) &&
    Array.isArray(data.rows) && data.rows.length === models.size && anchors.length === models.size, 'coverage');
  const seen = new Set<string>();
  const out: LeaderboardRow[] = [];
  for (const [i, entry] of data.rows.entries()) {
    check(entry && Object.keys(entry).sort().join() === 'cost,costEst,logo,model,name,org,time,timeEst,v', 'schema');
    const { name, model, org, v, cost, time, costEst, timeEst } = entry;
    const [, href, body] = anchors[i];
    const cells = body.split(/<span\b[^>]*role="cell"[^>]*>/).slice(1).map(text);
    check(models.has(name) && models.get(name) === org && !seen.has(name) &&
      model === name.toLowerCase().replace(/[. ]/g, '-') && href === '/leaderboard/models/' + model &&
      cells.length === 8 && cells[0] === String(i + 1) && text(body.match(/<strong>(.*?)<\/strong>/)?.[1] ?? '') === name,
    'identity or rank');
    seen.add(name);
    check(Array.isArray(v) && v.length === 17 && v.every(n => Number.isFinite(n) && n >= 0 && n <= 100 &&
      Number(n.toFixed(2)) === n), 'percentages for ' + name);
    const [overall, ...rates] = v;
    // Verify consistency to the precision of both printed sides. The published overall is authoritative.
    const difference = rates.reduce((sum, n) => sum + Math.round(n * 100), 0) - 16 * Math.round(overall * 100);
    check(Math.abs(difference) <= 16 && (!i || out[i - 1].score >= overall), 'overall for ' + name);
    const display = (n: number) => n === 100 ? '100' : n.toFixed(n === 0 ? 2 : 1);
    check(v.slice(0, 4).every((n, j) => display(n) === cells[j + 2]) &&
      (i || page.includes('Top score ' + display(overall) + ' ')), 'visible scores for ' + name);
    const seconds = Math.round(time);
    const clock = Math.floor(seconds / 60) + ' min ' + String(seconds % 60).padStart(2, '0') + ' s';
    check(timeEst === false && Number.isFinite(time) && time > 0 && time <= 1800 && cells[7] === clock, 'time for ' + name);
    check(costEst === (name === 'Ora') && Number.isFinite(cost) && cost > 0 &&
      cells[6] === '$' + (costEst ? cost.toFixed(3) + ' est.' : cost.toFixed(2)), 'cost for ' + name);
    const metrics: Record<string, number> = Object.fromEntries(Object.keys(parts).map((key, j) => [key, rates[j]]));
    metrics.time = time;
    if (costEst) metrics.estimatedCost = cost;
    // The source gives a range of scored trials. Do not assign the planned 480 to each row.
    out.push({
      model: name, score: overall, metrics, preserveSourceNumbers: true,
      setting: 'XDOF, high reasoning effort' + (name.endsWith(' Preview') ? ', Preview' : ''),
      ...(!costEst ? { cost, preserveCostPrecision: true } : {}),
    });
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'ember-0', url, feed: url, host: 'Playground',
  terms: 'Playground permits this public leaderboard path in robots.txt and links no separate terms. This reader uses only its published score table.',
  headline: 'Playground reports XDOF’s mean success rate on 16 equally weighted tasks. XDOF excludes invalidated trials. The October launch chart appears separately.',
  parts, costPer: 'task',
  stats: {
    time: { name: 'Time per attempt', unit: 'seconds', better: 'lower' },
    cost: { name: 'Reported cost per attempt', unit: 'usd', better: 'lower' },
    estimatedCost: { name: 'Estimated cost per attempt', unit: 'usd', better: 'lower',
      note: 'Playground estimates Ora’s cost using one H100 at $3.29 per hour.' },
  },
  fetch: async () => readEmber0(await fetchText(url)),
};
export default board;
