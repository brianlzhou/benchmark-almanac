import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import type { MeasureTable, MeasureColumn } from '../../../src/lib/measure-tables.ts';
import { tables, text } from '../html.ts';
import { fetchText, parseCsv } from '../util.ts';

const site = 'https://embodiedanalysis.com/';
const draft = site + 'assets/data/cost_per_task_2026-11-20.csv';
const fit15 = site + 'assets/data/model_metrics_2026-12-04.csv';
const benchmark = 'embodied-analysis-physical-agent';
type Panel = 'action' | 'world';
type Resolve = (name: string) => string | undefined;
// A different model can replace one in the same position without changing the entry count.
const original = {
  action: ['Claude Opus 5.6', 'GPT-6.3 Astra', 'GPT 6 Astra', 'Claude Fable 5.2', 'Gemini 4 Argon', 'Claude Opus 5.5',
    'Claude Opus 5', 'Gemini Helium', 'Claude Fable 5.1', 'DeepSeek V4.1 Flash 1214', 'Muse Wonder', 'Muse Ember 1.1',
    'GPT 6 Sol', 'MiniMax M3.1 Flash', 'GPT-6.2 Astra', 'GPT-6.2 Sol', 'Gemini 4 Neon', 'GLM-5.4'],
  world: ['Seedance 2', 'Seedance 2.5', 'MiniMax H3', 'Wan 2.7', 'FLUX 3', 'Kling v3 Pro', 'Wan 3', 'Gemini Omni Flash',
    'Grok Imagine 1.5', 'Grok Imagine', 'Vidu Q3', 'Cosmos 3 Super', 'Veo 3.1', 'LTX 2.5 Pro'],
};
function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('Embodied Analysis changed ' + field);
}

// The public chart rounds its literal ratings to integers. Parse just the named list as data.
export function ratings(html: string, type: Panel) {
  const action = type === 'action';
  const title = action ? 'Physical Agent' : 'World Model';
  const section = html.split('const CURRENT_' + type.toUpperCase() + '_MODELS=[');
  check(section.length === 2 && section[1].includes('];'), title + ' series');
  const literal = section[1].split('];')[0].replace(/^\s*\/\/[^\n]*/gm, '');
  const rows = new Map<string, number>();
  for (const item of literal.trim().split(/(?<=\}),\s*(?=\{)/)) {
    const entry = item.match(/^\{name:"([^"\\]+)",elo:(\d+(?:\.\d+)?)\}$/);
    check(entry, title + ' rating syntax');
    const [, name, elo] = entry;
    check(name.trim() === name && !rows.has(name) && Number.isFinite(+elo) && +elo > 0, title + ' model');
    rows.set(name, Number(elo));
  }
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  const blocks = visible.split('aria-label="' + title + ' model scores"');
  check(blocks.length === 2 && blocks[1].split('aria-label=')[0].includes('Elo Average'), title + ' metric');
  const block = blocks[1].split('Elo Average')[0];
  const count = Number(block.match(/--model-count:(\d+)/)?.[1]);
  const cells = block.split('<div class="hero-column">').slice(1);
  check(original[type].every(name => rows.has(name)) && cells.length === count && rows.size === count, title + ' coverage');
  const seen = new Set<string>();
  return cells.map(cell => {
    const name = text(cell.match(/<span class="hero-model-name">([^<]+)<\/span>/)?.[1] ?? '');
    const rating = rows.get(name);
    check(name && !seen.has(name) && rating !== undefined &&
      rating.toFixed(0) === cell.match(/<span class="num">(\d+)<\/span>/)?.[1], title + ' displayed Elo for ' + name);
    seen.add(name);
    // The methods do not specify an audio setting. Avoid the catalog's Veo 3.1 Audio alias.
    const model = !action && name === 'Veo 3.1' ? name + ' (edition unspecified)' : name;
    return { model, score: rating };
  });
}

interface Efficiency {
  name: string; model_id?: string; elo: number; cost: number; tokens: number;
  basis?: string; confidence?: string; cost_low?: number; cost_high?: number;
  input_tokens?: number; model_calls?: number; elo_fit_id?: number;
  elo_ci_low?: number; elo_ci_high?: number; tasks_recorded?: number; tasks_scheduled?: number;
  reasoning_effort_requested?: string; source?: string;
}
const metric = (name: string, definition: string, unit: string, score = false): MeasureColumn =>
  ({ name, definition, unit, better: score ? 'higher' : null, kind: score ? 'score' : 'stat' });
const elo = metric('Elo', 'Rating in this comparison.', 'Elo', true);
const cost = metric('Cost', 'API token cost per task, excluding simulation and judging.', 'USD');
const output = metric('Output tokens', 'Mean output tokens per task, including reasoning.', 'tokens');
const basis = (source: string, confidence?: string) => {
  const label = new Map([
    ['measured on RD10', 'Measured on RoboDojo'],
    ['transferred from RoboCasa/RoboLab Elo campaign', 'Estimate from RoboCasa and RoboLab'],
    ['transferred from robocurve-ten (Inspect)', 'Estimate from RoboCurve Ten'],
    ['local VLA, no API cost', 'Local policy without API costs'],
    ['owner-supplied', 'Publisher estimate'],
  ]).get(source);
  check(label && (!confidence || ['low', 'medium', 'high', 'n/a (GPU time only)'].includes(confidence)), 'cost basis');
  return confidence && !confidence.startsWith('n/a') ? label + ' · ' + confidence + ' confidence' : label;
};
function identity(label: string, resolve: Resolve) {
  const model = resolve(label);
  return { label, ...(model && { model }) };
}
function number(s: string) {
  check(/^\d+(?:\.\d+)?$/.test(s) && Number.isFinite(+s), 'numeric field');
  return Number(s);
}

function november(records: Record<string, string>[], resolve: Resolve, retrieved: string): MeasureTable {
  const rows = records.map(r => {
    const local = r.model_id === 'pi0-5';
    const label = r.website_name;
    check(label && r.model_id && r.confidence && ((label === 'GPT 6 Sol') === (r.model_id === 'gpt-5-6-sol')), 'November identifier');
    const values = [r.usd_per_task_low, r.usd_per_task_high, r.input_tokens_per_task, r.output_tokens_per_task, r.model_calls_per_task]
      .map(v => local && v === '' ? null : number(v));
    const usd = number(r.usd_per_task);
    check(local ? usd === 0 && values.every(v => v === null) : values[0]! <= usd && usd <= values[1]!, 'cost bounds');
    return { ...identity(label, resolve), setting: basis(r.basis, r.confidence), values: [number(r.elo_fit11), usd, ...values] };
  });
  check(rows.length === 20 && new Set(records.map(r => r.model_id)).size === 20 &&
    new Set(rows.map(r => r.label)).size === 20 && rows.some(r => r.label === 'GPT 6 Sol'), 'November edition');
  return {
    key: 'november-efficiency', title: 'November 20 cost study · rating fit 11', source: draft, retrieved,
    locator: 'Physical Agent Index draft, cost and token data',
    condition: 'The November draft uses a separate set of ratings. The authors measured some runs on RoboDojo and estimated others from earlier campaigns.',
    note: 'The authors identify GPT 6 Sol as GPT-5.6 Sol. They priced MiniMax at its paid rate. The zero for π0.5 covers API costs only. Local hardware still costs money.',
    columns: [elo, cost, metric('Low', 'Lower cost estimate.', 'USD'), metric('High', 'Upper cost estimate.', 'USD'),
      metric('Input tokens', 'Mean input tokens per task.', 'tokens'), output, metric('Calls', 'Mean model calls per task.', 'calls')],
    rows,
  };
}

function december(csv: string, resolve: Resolve, retrieved: string): MeasureTable {
  const rows = parseCsv(csv.replace(/^\uFEFF/, '')).map(r => {
    const label = r.model;
    const score = number(r.elo_score), low = number(r.elo_ci_low), high = number(r.elo_ci_high);
    check(label && r.elo_fit_id === '15' && low < score && score < high && r.reasoning_effort_requested === 'medium'
      && r.tasks_recorded === '10' && r.tasks_scheduled === '10', 'December edition');
    return { ...identity(label, resolve), setting: 'Medium reasoning requested',
      values: [score, low, high, number(r.cost_per_task_usd), number(r.output_tokens_per_task), number(r.tasks_recorded), number(r.tasks_scheduled)] };
  });
  check(rows.length === 4 && new Set(rows.map(r => r.label)).size === 4, 'December coverage');
  return {
    key: 'december-efficiency', title: 'December 4 cost study · rating fit 15', source: fit15, retrieved,
    locator: 'Supplemental model metrics, Elo intervals and task counts',
    condition: 'The authors report four runs with ten tasks each. The file gives confidence bounds without specifying the confidence level.',
    columns: [elo, metric('Lower', 'Lower bound of the published Elo interval.', 'Elo'),
      metric('Upper', 'Upper bound of the published Elo interval.', 'Elo'), cost, output,
      metric('Recorded', 'Number of recorded tasks.', 'tasks'), metric('Scheduled', 'Number of scheduled tasks.', 'tasks')],
    rows,
  };
}

export function readPhysicalAgent(html: string, older: string, newer: string, resolve: Resolve, retrieved: string) {
  const published = ratings(html, 'action');
  const payload = [...html.matchAll(/<script type="application\/json" id="efficiency-data"[^>]*>([^<]+)<\/script>/g)];
  check(payload.length === 1, 'efficiency payload');
  const data = JSON.parse(payload[0][1]);
  check(data.status === 'owner-supplied-draft' && site + data.source === draft && site + data.supplemental_source === fit15, 'efficiency sources');
  const profiles = new Map<string, Efficiency>();
  for (const p of data.models as Efficiency[]) {
    check(p.name && !profiles.has(p.name) && [p.elo, p.cost, p.tokens].every(n => Number.isFinite(n) && n > 0), 'efficiency values');
    profiles.set(p.name, p);
  }
  check(profiles.size === published.length && profiles.get('GPT 6 Sol')?.model_id === 'gpt-5-6-sol', 'model identities');
  const originalCosts = parseCsv(older);
  const nov = november(originalCosts, resolve, retrieved), dec = december(newer, resolve, retrieved);
  const costRows = new Map<string, string>(), tokenRows = new Map<string, string>();
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  for (const [head, ...body] of tables(visible)) {
    if (head[1]?.text !== 'Capability Index (Elo)') continue;
    const target = head[2]?.text === 'Cost per task (USD)' ? costRows : head[2]?.text === 'Output tokens per task' ? tokenRows : null;
    check(target, 'efficiency units');
    for (const row of body) {
      const name = row[0].text, p = profiles.get(name);
      check(p && !target.has(name) && row.length === 3 && p.elo.toFixed(0) === row[1].text.replaceAll(',', ''), 'efficiency rating');
      target.set(name, row[2].text.replaceAll(',', ''));
    }
  }
  check(costRows.size === profiles.size && tokenRows.size === profiles.size, 'efficiency tables');
  const live: MeasureTable = {
    key: 'current-efficiency', title: 'Cost and output tokens per task', source: site + '#physical-agent-efficiency', retrieved,
    locator: 'Physical Agent Efficiency, cost and output token tables',
    condition: 'The publisher combines several rating updates without recalibration. Its cost chart retains extra Elo digits for some earlier runs.',
    note: 'Costs cover API tokens. They exclude simulation and judging. The publisher describes these estimates as a draft. Transfer estimates use other robot tasks.',
    columns: [elo, cost, output], rows: [],
  };
  const rows = published.map(({ model, score }): LeaderboardRow => {
    const p = profiles.get(model);
    check(p && Math.abs(p.elo - score) <= 0.500001 && costRows.get(model) === '$' + p.cost.toFixed(2) &&
      tokenRows.get(model) === String(p.tokens), 'cost or output for ' + model);
    let setting: string;
    if (p.elo_fit_id === 15) {
      const ref = dec.rows.find(r => r.label === model);
      check(ref && p.reasoning_effort_requested === 'medium' &&
        [p.elo, p.elo_ci_low, p.elo_ci_high, p.cost, p.tokens, p.tasks_recorded, p.tasks_scheduled].every((n, j) => ref.values[j] === n),
      'December efficiency evidence');
      setting = 'December 4 · medium reasoning requested';
    } else if (p.model_id) {
      const ref = nov.rows.find(r => r.label === model);
      check(ref && originalCosts.some(r => r.website_name === model && r.model_id === p.model_id) &&
        p.basis && basis(p.basis, p.confidence) === ref.setting &&
        [p.elo, p.cost, p.cost_low, p.cost_high, p.input_tokens, p.tokens, p.model_calls].every((n, j) => ref.values[j] === n),
      'November efficiency evidence');
      setting = ref.setting;
    } else {
      const date = p.source?.match(/^assets\/data\/model_metrics_(\d{4}-\d\d-\d\d)\.csv$/)?.[1];
      check(date && new Date(date).toISOString().slice(0, 10) === date, 'efficiency update');
      setting = date + ' · ' + (p.basis ? basis(p.basis) : 'Publisher data');
    }
    live.rows.push({ ...identity(model, resolve), setting, values: [p.elo, p.cost, p.tokens] });
    // The shared tokens field rounds to integers. Keep fractional token averages as published.
    return { model, score, preserveSourceNumbers: true, metrics: { apiCost: p.cost, outputTokens: p.tokens, efficiencyElo: p.elo } };
  });
  return { rows, tables: { [benchmark]: [live, dec, nov] } };
}

export function embodiedAnalysis(type: Panel): Leaderboard {
  const url = site + 'articles/' + type + '-model-eval-method';
  const terms = 'Public aggregate results. The site allows reads in robots.txt. The methodology pages link no additional terms.';
  if (type === 'world') return {
    benchmark: 'embodied-analysis-world-model', url, feed: url + ' (World Model chart data)', terms,
    async fetch() { return ratings(await fetchText(url), type); },
  };
  async function read(resolve: Resolve, retrieved: string) {
    return readPhysicalAgent(await fetchText(site), await fetchText(draft), await fetchText(fit15), resolve, retrieved);
  }
  return {
    benchmark, url, feed: site + ' (Physical Agent and efficiency charts, November and December cost studies)', terms,
    aliases: { 'GPT 6 Sol': 'gpt-5-6-sol' },
    headline: 'The authors identify their GPT 6 Sol entry as GPT-5.6 Sol. The efficiency study uses separate estimates and older Elo values.',
    chart: {
      title: 'Physical Agent Elo by estimated token cost',
      x: { key: 'apiCost', unit: '$', label: 'API cost per task', better: 'lower', log: true },
      y: { key: 'efficiencyElo', unit: 'Elo', label: 'Efficiency study rating', better: 'higher' },
      note: 'The publisher combines several updates. Some costs use estimates from other tasks. Simulation and judging are excluded.',
    },
    stats: {
      apiCost: { name: 'Estimated API cost per task', unit: 'usd', better: 'lower' },
      outputTokens: { name: 'Output tokens per task', unit: 'tokens' },
      efficiencyElo: { name: 'Efficiency study Elo', unit: 'elo', better: 'higher' },
    },
    async fetch() { return (await read(() => undefined, '')).rows; },
    fetchWithTables: read,
  };
}
