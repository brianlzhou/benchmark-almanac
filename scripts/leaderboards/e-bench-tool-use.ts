// arXiv 2607.23722. Table 3 covers all 323 tasks. Table 6 repeats both
// configurations on a 265-task subset. Its twelfth model has no full run.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, paperChartRows, numberCell, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2607.23722';
const rename: Record<string, string> = { 'Opus-4.8': 'Claude Opus 4.8', Hy3: 'Tencent Hy3' };
const models = ['Kimi-K3', 'GPT-5.5', 'Opus-4.8', 'Grok-4.5', 'GLM-5.2', 'Qwen-3.7-Max',
  'Hy3', 'Seed-2.1-Pro', 'Gemini-3.5-Flash', 'MiniMax-M3', 'DeepSeek-V4-Pro'];

// Figures 8 and 10, top panels, in the order of Table 3. Transcribe only
// labeled percentages. Appendix A.2 explicitly supplies the zeroes and
// four no-C counts. Kimi-K3 all-C is 93% in Figure 10 but 94% in A.2.
const pdf = 'https://arxiv.org/pdf/2607.23722';
const pdfDigest = '1a335bd53bdcf1b455120d6f27f14e1ad9413c95d94800433253edfc298a3746';
const shares: Record<string, Record<string, number>> = {
  'Kimi-K3': { noCodeTasks: 6 },
  'GPT-5.5': { allCode: 97, noCode: 0, noCodeTasks: 0 },
  'Opus-4.8': { allCode: 99 },
  'Grok-4.5': { allCode: 95, noCodeTasks: 2 },
  'GLM-5.2': { allCode: 87, mixedCode: 7 },
  'Qwen-3.7-Max': { allCode: 87, mixedCode: 8 },
  Hy3: { allCode: 56, mixedCode: 31, noCode: 13 },
  'Seed-2.1-Pro': { allCode: 86, mixedCode: 14 },
  'Gemini-3.5-Flash': { allCode: 100, mixedCode: 0, noCode: 0, noCodeTasks: 0 },
  'MiniMax-M3': { allCode: 76, mixedCode: 21 },
  'DeepSeek-V4-Pro': { allCode: 86, mixedCode: 11 },
};

function table(html: string, id: string, groups: string, header: string, names: string[], ranked = false) {
  const [, body, duplicate] = html.split('id="' + id + '"');
  if (!body || duplicate !== undefined) throw new Error('Missing or repeated E-Bench table ' + id);
  const section = body.split('</figure>')[0];
  if (id === 'A1.T6' && (!section.includes('alttext="265"') ||
      !section.includes('tasks that Muse-Spark-1.1 completes'))) throw new Error('E-Bench subset changed');
  const [raw, extra] = paperTables(section);
  if (!raw || extra) throw new Error('E-Bench table boundary changed');
  const [a, b, ...rows] = raw.map(r => r.map(c => c.text));
  const spans = ranked ? '1|1|3|3' : id === 'A1.T5' ? '1|3|2|2' : '1|5|5';
  if (raw[0]?.map(c => c.attrs.colspan ?? '1').join('|') !== spans || a?.join('|') !== groups || b?.join('|') !== header || rows.length !== names.length) {
    throw new Error('E-Bench schema changed ' + id);
  }
  const byName = new Map<string, string[]>();
  for (const [i, row] of rows.entries()) {
    const model = row[ranked ? 1 : 0];
    if (row.length !== b.length || !names.includes(model) || byName.has(model) ||
        (ranked && (row[0] !== String(i + 1) || names[i] !== model))) throw new Error('E-Bench model or rank changed');
    byName.set(model, row);
  }
  return byName;
}

function positive(s: string) {
  const value = numberCell(s);
  if (!Number.isFinite(value) || value <= 0) throw new Error('Invalid E-Bench cost or count');
  return value;
}

function pct(s: string) {
  if (!/^\d+(?:\.\d+)?%$/.test(s)) throw new Error('Expected E-Bench percentage');
  const n = Number(s.slice(0, -1));
  if (n > 100) throw new Error('E-Bench percentage exceeds 100');
  return n;
}

function rates(row: string[], start: number) {
  const [avg, any, all] = row.slice(start, start + 3).map(pct);
  if (any < avg || all > avg) throw new Error('Inconsistent E-Bench success rates');
  return [avg, any, all];
}

export function eBenchRows(html: string): LeaderboardRow[] {
  const main = table(html, 'S4.T3', '|Model|E-Bench|E-Bench -Code',
    '||Avg@3|Pass@3|Pass 3|Avg@3|Pass@3|Pass 3', models, true);
  const prices = table(html, 'A1.T5', '|Price ($/M)|E-Bench|E-Bench -Code',
    'Model|p_{in}|p_{cache}|p_{out}|Avg@3|Cost ($)|Avg@3|Cost ($)', models);
  const subset = table(html, 'A1.T6', '|E-Bench|E-Bench -Code',
    'Model|Avg@3|Pass@3|Pass 3|MCP|#turns|Avg@3|Pass@3|Pass 3|MCP|#turns', [...models, 'Muse-Spark-1.1']);
  const prose = text(html.replace(/<math\b[^>]*alttext="([^"]*)"[^>]*>[\s\S]*?<\/math>/g, '$1').replaceAll('\\%', '%'));
  if (!prose.includes('highest available thinking effort') || !prose.includes('per-trial success rate averaged over all tasks and trials') ||
      !html.includes('id="abstract1.m1" class="ltx_Math" alttext="323"')) throw new Error('E-Bench protocol changed');
  const calls = new Map<string, Record<string, number>>();
  for (const [, name, n, tokens] of prose.matchAll(/([\w.-]+) issues only ([\d.]+) tool calls per turn(?: on average)? and consumes ([\d.]+)M tokens per task/g)) {
    if (!['Grok-4.5', 'Seed-2.1-Pro'].includes(name) || calls.has(name)) throw new Error('E-Bench efficiency cohort changed');
    calls.set(name, { callsPerTurn: positive(n), totalTokensM: positive(tokens) });
  }
  const interaction = prose.match(/interaction through code \(e\.g\., (\d+%) for Gemini-3\.5-Flash and (\d+%) for Opus-4\.8\)/);
  if (calls.size !== 2 || !interaction) throw new Error('E-Bench efficiency measures changed');
  return checked(models.map((name): LeaderboardRow => {
    const m = main.get(name)!, p = prices.get(name)!, s = subset.get(name)!;
    const [score, passAt3, passPow3] = rates(m, 2);
    const [codeAvg3, codePassAt3, codePassPow3] = rates(m, 5);
    const [subsetAvg3, subsetPassAt3, subsetPassPow3] = rates(s, 1);
    const [subsetCodeAvg3, subsetCodePassAt3, subsetCodePassPow3] = rates(s, 6);
    const cost = positive(p[5]), codeCost = positive(p[7]);
    if (Math.abs(pct(p[4]) - score) > 0.050001) throw new Error('E-Bench cost and score differ');
    const metrics: Record<string, number> = {
      passAt3, passPow3, codeAvg3, codePassAt3, codePassPow3, costPerTask: cost,
      priceIn: positive(p[1]), priceCache: positive(p[2]), priceOut: positive(p[3]),
      subsetAvg3, subsetPassAt3, subsetPassPow3, subsetCalls: positive(s[4]), subsetTurns: positive(s[5]),
      subsetCodeAvg3, subsetCodePassAt3, subsetCodePassPow3, subsetCodeCalls: positive(s[9]), subsetCodeTurns: positive(s[10]),
      ...calls.get(name), ...shares[name],
    };
    if (name === 'Gemini-3.5-Flash') metrics.codeInteractionShare = pct(interaction[1]);
    if (name === 'Opus-4.8') metrics.codeInteractionShare = pct(interaction[2]);
    // In v1 the Gemini Code cost row repeats Table 6's subset score. Both
    // Table 3 and section 4.2.2 say 62.54%. Do not pair that cost with it.
    if (Math.abs(pct(p[6]) - codeAvg3) <= 0.050001) metrics.codeCost = codeCost;
    else if (name !== 'Gemini-3.5-Flash' || codeAvg3 !== 62.54 || pct(p[6]) !== 59.1 ||
             subsetCodeAvg3 !== 59.1 || codeCost !== 0.189) throw new Error('E-Bench-Code cost and score differ');
    return { model: rename[name] ?? name, score, trials: 3, cost, metrics };
  }), models.length);
}

const stats: NonNullable<Leaderboard['stats']> = {
  passAt3: { name: 'Pass@3', unit: '%', better: 'higher', note: 'Tasks with at least one successful trial.' },
  passPow3: { name: 'Pass^3', unit: '%', better: 'higher', note: 'Tasks with three successful trials.' },
  codeAvg3: { name: 'E-Bench-Code Avg@3', unit: '%', better: 'higher' },
  codePassAt3: { name: 'E-Bench-Code Pass@3', unit: '%', better: 'higher' },
  codePassPow3: { name: 'E-Bench-Code Pass^3', unit: '%', better: 'higher' },
  costPerTask: { name: 'Cost per task', unit: 'usd', better: 'lower' },
  codeCost: { name: 'E-Bench-Code cost per task', unit: 'usd', better: 'lower',
    note: 'Table 5 pairs the Gemini 3.5 Flash cost with a different score, so we omit that cost.' },
  priceIn: { name: 'Fresh input price', unit: 'usd-per-mtok', better: 'lower' },
  priceCache: { name: 'Cached input price', unit: 'usd-per-mtok', better: 'lower' },
  priceOut: { name: 'Output price', unit: 'usd-per-mtok', better: 'lower' },
  allCode: { name: 'Code in all three trials', unit: '%', note: 'Share of E-Bench-Code tasks with code execution in every trial.' },
  mixedCode: { name: 'Code in one or two trials', unit: '%', note: 'Share of E-Bench-Code tasks with code execution in some trials.' },
  noCode: { name: 'Code in zero trials', unit: '%', note: 'Share of E-Bench-Code tasks with no code execution.' },
  noCodeTasks: { name: 'Tasks without code execution', unit: 'count', note: 'E-Bench-Code tasks with no code execution in any trial.' },
  callsPerTurn: { name: 'Tool calls per turn', unit: 'count' },
  totalTokensM: { name: 'Input and output tokens per task', unit: 'millions', better: 'lower' },
  codeInteractionShare: { name: 'E-Bench-Code interactions through code', unit: '%' },
};
for (const code of [false, true]) {
  const prefix = code ? 'subsetCode' : 'subset';
  const label = (code ? 'E-Bench-Code' : 'E-Bench') + ' (265 tasks) ';
  stats[prefix + 'PassAt3'] = { name: label + 'Pass@3', unit: '%', better: 'higher' };
  stats[prefix + 'PassPow3'] = { name: label + 'Pass^3', unit: '%', better: 'higher' };
  stats[prefix + 'Calls'] = { name: label + 'tool calls per task', unit: 'count', better: 'lower' };
  stats[prefix + 'Turns'] = { name: label + 'turns per task', unit: 'count', better: 'lower' };
}

export default {
  benchmark: 'e-bench-tool-use', static: 'paper', url: 'https://arxiv.org/abs/2607.23722', feed,
  terms: PAPER_TERMS, costPer: 'task', stats,
  headline: 'Avg@3 averages success across three independent trials of each of the 323 tasks using domain tools alone.',
  parts: {
    subsetAvg3: { name: 'E-Bench Avg@3', group: '265 tasks assessed for Muse-Spark-1.1' },
    subsetCodeAvg3: { name: 'E-Bench-Code Avg@3', group: '265 tasks assessed for Muse-Spark-1.1' },
  },
  chart: {
    title: 'Avg@3 versus total API cost per task',
    x: { key: 'cost', label: 'Mean cost per task', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Avg@3', unit: '%', better: 'higher' },
    note: 'Figure 1 compares the cost of input, cached input and output tokens with average success on E-Bench.',
  },
  async fetch() { return paperChartRows(pdf, pdfDigest, eBenchRows(await paperHtml(feed))); },
} satisfies Leaderboard;
