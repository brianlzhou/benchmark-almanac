import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const url = 'https://worldengine.ai/wedex/';
const harness = 'WEDex Harness';
const aliases = {
  'Astra 6.3': 'gpt-6-3-astra', 'Astra 6.2': 'gpt-6-2-astra', 'Sol 6.2': 'gpt-6-2-sol',
  'Fable 5.2': 'claude-fable-5-2', 'Opus 5.5': 'claude-opus-5-5',
  'Gemini 4 Neon': 'gemini-4-neon', 'Gemini 4 Carbon': 'gemini-4-carbon',
};

function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('WEDex: ' + why);
}

function percent(s: string) {
  check(/^\d+(?:\.\d+)?%$/.test(s) && Number(s.slice(0, -1)) <= 100, 'invalid percentage');
  return Number(s.slice(0, -1));
}
function money(s: string) {
  check(/^\$\d+\.\d\d$/.test(s) && Number.isFinite(Number(s.slice(1))), 'invalid cost');
  return Number(s.slice(1));
}

// Match by the long model label. The efficiency table uses a different order.
// Its averages include failures. The separate 320-run behavior table does not cover the full set.
function addEfficiency(body: string, rows: LeaderboardRow[]) {
  const section = body.match(/<section\b[^>]*\bid="efficiency"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  const copy = text(section);
  check(copy.includes('330 full-harness runs per model') && copy.includes('token counts are averages per run.'), 'efficiency scope');
  const matches = tables(section).filter(t => t[0]?.some(cell => cell.text === 'Tokens in'));
  check(matches.length === 1, 'missing efficiency table');
  const [head, ...values] = matches[0];
  check(head.map(c => c.text).join('|') === 'Model|Per run|Per success|Decisions|LLM calls|Reply time per call median · 90th pct.|Tool calls|Moves|Tokens in|Tokens out', 'efficiency columns');
  const pending = new Map(rows.map(r => [r.model, r]));
  for (const cells of values) {
    check(cells.length === 10, 'incomplete efficiency row');
    const name = text(cells[0].html.match(/<span class="eff-full">([^<]+)<\/span>/)?.[1] ?? '');
    const row = pending.get(name);
    const v = cells.map(c => c.text.replace(/\s+/g, ''));
    check(row && row.metrics && row.cost === money(v[1]) && row.metrics.costPerSuccess === money(v[2]), 'efficiency identity or price');
    pending.delete(name);
    const latency = /^(\d+)s·(\d+)s$/.exec(v[5]);
    check(latency && +latency[1] <= +latency[2] && [3,4,6,7].every(i => /^\d+$/.test(v[i])), 'invalid calls or latency');
    check(/^\d+\.\d\dM$/.test(v[8]) && /^\d+k$/.test(v[9]), 'unexpected token units');
    row.tokens = Number(v[9].slice(0, -1)) * 1000;
    Object.assign(row.metrics, {
      inputTokens: Number(v[8].replace('.', '').slice(0, -1)) * 10000,
      decisions: +v[3], modelCalls: +v[4], medianSeconds: +latency[1], p90Seconds: +latency[2],
      toolCalls: +v[6], moves: +v[7],
    });
    check(Number.isSafeInteger(row.tokens) && row.tokens > 0 && Object.values(row.metrics).every(Number.isFinite), 'invalid efficiency count');
  }
  check(!pending.size, 'incomplete efficiency roster');
}

export function wedexRows(html: string): LeaderboardRow[] {
  // Task buttons and ablations reuse data-rate. Only this section reports all 330 runs.
  const body = html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const sections = [...body.matchAll(/<section\b[^>]*\bid="overall"[^>]*>([\s\S]*?)<\/section>/g)];
  check(sections.length === 1, 'expected a single overall section');
  const section = sections[0][1];
  const method = text(body.match(/<section\b[^>]*\bid="method"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '');
  check(method.includes('All 7 models attempt all 33 tasks with the full harness, 10 runs each.') &&
    method.includes('All models use high reasoning effort. Each run has a 40-minute budget.'), 'protocol changed');
  const overview = text(section);
  check(overview.includes('2,310 runs across all 33 tasks with the full harness.') &&
    overview.includes('Lines show 95% confidence intervals for the success rate.'), 'coverage or interval changed');
  const header = [...section.matchAll(/<span role="columnheader"[^>]*>(.*?)<\/span>/gs)].map(m => text(m[1]));
  check(header.join('|') === 'Model|Success rate|Steps completed|Cost per run|Cost per success|Time per run', 'columns changed');
  const missing = new Set(Object.keys(aliases));
  const rows: LeaderboardRow[] = [];
  for (const [, tag, cells] of section.matchAll(/<div\b([^>]*\brole="row"[^>]*)>([\s\S]*?)<\/div>/g)) {
    if (tag.includes('lb-head')) continue;
    const pairs = [...tag.matchAll(/\bdata-([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]);
    const d = Object.fromEntries(pairs);
    check(Object.keys(d).length === pairs.length && missing.delete(d.model), 'duplicate or unreviewed model');
    const values = [...cells.matchAll(/<b\b[^>]*>(.*?)<\/b>/gs)].map(m => text(m[1]));
    check(values.length === 2 && values[0] === d.model && values[1] === d.rate, 'visible model or rate mismatch');
    check(text(cells).endsWith([d.model, d.rate, d.progress, d.cost, d.win, d.time].join(' ')), 'visible values disagree');
    const score = percent(d.rate);
    const count = /^(\d+)\/330$/.exec(d.count);
    // Validate against this row's count only. The publisher supplies the ranked rate.
    check(count && Number((100 * Number(count[1]) / 330).toFixed(1)) === score, 'trial count disagrees');
    const ci = /^(\S+%) – (\S+%)$/.exec(d.ci);
    check(ci, 'missing interval');
    const low = percent(ci[1]), high = percent(ci[2]);
    check(low <= score && score <= high && low < high, 'invalid interval');
    const time = /^(\d+(?:\.\d+)?) min$/.exec(d.time);
    check(time && Number.isFinite(Number(time[1])), 'invalid time per run');
    rows.push({
      model: d.model, score, setting: 'Full harness · high', harness, trials: 330, low, high, cost: money(d.cost),
      metrics: { successes: Number(count[1]), steps: percent(d.progress), costPerSuccess: money(d.win), minutes: Number(time[1]) },
    });
  }
  check(!missing.size && rows.length === 7, 'incomplete roster');
  check(rows.every((r, i) => !i || rows[i - 1].score >= r.score), 'unexpected ranking order');
  const headline = text(body.match(/<p\b[^>]*\blb-tldr\b[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? '');
  check(headline.startsWith(rows[0].model + ' performs best') &&
    headline.includes(' ' + rows[0].score + '% of its runs.'), 'headline disagrees');
  addEfficiency(body, rows);
  return rows;
}

export default {
  benchmark: 'wedex', url: url + '#overall', feed: url,
  terms: 'WorldEngine publishes the ranking for reference and licenses the harness code under MIT.',
  aliasesOnly: true, aliases, reference: [harness],
  stats: {
    successes: { name: 'Successful runs', unit: 'count', better: 'higher' },
    steps: { name: 'Steps completed', unit: '%', better: 'higher' },
    costPerSuccess: { name: 'Cost per success', unit: 'usd', better: 'lower' },
    decisions: { name: 'Decisions per run', unit: 'count' },
    modelCalls: { name: 'Model calls per run', unit: 'count' },
    toolCalls: { name: 'Tool calls per run', unit: 'count' },
    moves: { name: 'Moves per run', unit: 'count' },
    medianSeconds: { name: 'Median reply time per call', unit: 'seconds', better: 'lower' },
    p90Seconds: { name: '90th percentile reply time per call', unit: 'seconds', better: 'lower' },
    inputTokens: { name: 'Mean input tokens per run', unit: 'tokens', note: 'The board rounds to hundredths of a million.' },
    tokens: { name: 'Mean output tokens per run', unit: 'tokens', note: 'The board rounds to thousands.' },
    minutes: { name: 'Time per run', unit: 'minutes' },
  },
  async fetch() { return wedexRows(await fetchText(url)); },
} satisfies Leaderboard;
