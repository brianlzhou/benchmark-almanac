// DAGroup-PKU's eight ten-hour training tasks. Never refit the score from rounded speedups.
// The authors refit the whole cohort whenever they add models. All pages must describe one revision.
// https://github.com/DAGroup-PKU/ResearchBoost-Agent/blob/bench/docs/eval-protocol.md#overall-score
import { setTimeout as delay } from 'node:timers/promises';
import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { costRows, costStats, readNumber, requireInfra as check, tasks, type Costs, type Numbers } from '../lib/boards/rsi-infra-cost.ts';

const site = 'https://ai4ai-for-anything.github.io/blog/rsi-infra-bench/';
const base = site + 'leaderboard/';
const index = base + 'index.html';
const makers = new Map([['Claude Code', 'Anthropic'], ['Codex', 'OpenAI'], ['Antigravity CLI', 'Google'], ['Qwen Code', 'Alibaba']]);
const taskList = Object.entries(tasks);
const stats: Record<string, BoardStat> = {
  ...costStats,
  allRuns20261223: { name: 'All runs reported on December 23, 2026', unit: 'count' },
  allRunsCost20261223: { name: 'API cost of all runs reported on December 23, 2026', unit: 'usd',
    note: 'The December 26 price update revised the MiniMax M3.1 Flash total. The eight scored runs cost the same.' },
  rank: { name: 'Overall rank', unit: 'count', better: 'lower' },
  bestOn: { name: 'Tasks won', unit: 'count', better: 'higher' },
  inputTokens: { name: 'Input tokens across eight tasks', unit: 'tokens' },
  outputTokens: { name: 'Output tokens across eight tasks', unit: 'tokens' },
  cacheHit: { name: 'Input cache hit rate', unit: '%' },
};
for (const [key, name] of taskList) {
  stats[key + 'Cost'] = { name: name + ' API cost', unit: 'usd', better: 'lower' };
  stats[key + 'Rank'] = { name: name + ' rank', unit: 'count', better: 'lower' };
  stats[key + 'Tier'] = { name: name + ' numerical tier', unit: 'score',
    note: 'N0 (0) means bitwise identity. N1 (1) means statistical equivalence. Both pass.' };
  stats[key + 'SelfBest'] = { name: name + ' best self-test', unit: 'speedup', better: 'higher',
    note: 'The agent reports this speedup during its run. The judge measures the final submission separately.' };
  stats[key + 'Rounds'] = { name: name + ' rounds', unit: 'count' };
  stats[key + 'Hours'] = { name: name + ' hours', unit: 'hours' };
}

function revision(html: string) {
  const dates = [...html.matchAll(/data as of (\d{4}-\d\d-\d\d \d\d:\d\d \(UTC\+8\))/g)];
  check(dates.length === 1, 'revision timestamp');
  return dates[0][1];
}

type Series = { k: string; name: string; short: string; tag: string; final: number };
type Feed = { tasks: Record<string, { name: string; series: Series[] }> };

// Keep the most precise published amount. The cost table prints $380 where the Pareto label gives $380.23.
// For Hy4, DeepSeek and M3.1 Flash the cost table has more digits. Do not sum rounded task prices.
export function preciseCost(chart: number, table: number): number {
  if (chart === table) return chart;
  const [rounded, precise] = Number.isInteger(chart) ? [chart, table] : [table, chart];
  check(Number.isInteger(rounded) && Math.abs(rounded - precise) <= 0.5, 'conflicting API costs');
  return precise;
}

// Overall bars also have model tooltips. Only the desktop and mobile
// Pareto plots have cost labels. Their quote styles can differ.
export function paretoLabels(html: string) {
  const blocks = [...html.matchAll(/<div class="pareto-wrap">([\s\S]*?)<\/div>/g)];
  check(blocks.length === 1, 'Pareto section');
  const plots = [...blocks[0][1].matchAll(/<svg class=(['"])pareto (pd|pm)\1[^>]*>([\s\S]*?)<\/svg>/g)];
  check(plots.length === 2 && plots[0][2] !== plots[1][2], 'Pareto plots');
  const [first, second] = plots.map(([, , , plot]) => {
    const dots = new Map<string, string>();
    for (const [, , id, , label] of plot.matchAll(/<a href=(['"])m-([a-z0-9-]+)\.html\1><g data-tip=(['"])([^'"]+)\3>/g)) {
      check(!dots.has(id), 'duplicate Pareto label ' + id);
      dots.set(id, label);
    }
    check(dots.size && dots.size === plot.split('<a ').length - 1 && dots.size === plot.split('data-tip=').length - 1,
      'Pareto links');
    return dots;
  });
  check(first.size === second.size && [...first].every(([id, tip]) => second.get(id) === tip), 'conflicting Pareto labels');
  return first;
}

function scoreboard(html: string) {
  const [rows, extra] = tables(html);
  const head = rows?.[0].map(c => c.text);
  const names = taskList.map(([, name]) => name);
  check(!extra && rows?.length >= 20 && head.join('|') === ['#', 'Model · harness', 'Score', ...names].join('|'), 'score columns');
  const count = rows.length - 1;
  const scripts = [...html.matchAll(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/g)];
  check(scripts.length === 1, 'published task data');
  const data = JSON.parse(scripts[0][1]) as Feed;
  check(data?.tasks && Object.keys(data.tasks).length === names.length, 'task count');
  for (const [key, name] of taskList) {
    const task = data.tasks[key];
    check(task?.name === name && task.series.length === count &&
      new Set(task.series.map(s => s.k)).size === count, 'task coverage ' + name);
  }
  const dots = paretoLabels(html);
  const ids = new Set<string>();
  const models = new Set<string>();
  let previous = Infinity;
  const entries = rows.slice(1).map((r, i) => {
    check(r.length === head.length && r[0].text === String(i + 1), 'score rank');
    const field = (key: string) => r[1].html.match(new RegExp('<span class=' + key + '>([^<]+)</span>'))?.[1];
    const id = r[1].html.match(/<a class=mrow href='m-([a-z0-9-]+)\.html'>/)?.[1];
    const model = field('mfull');
    const harness = field('hn');
    const org = field('mo');
    const warning = field('upd') ?? '';
    check(id && model && org && harness && makers.has(harness) && !ids.has(id) && !models.has(model), 'model or harness ' + model);
    ids.add(id);
    models.add(model);
    const [lab, context, unknown] = org.split(' · ');
    check(lab && !unknown && (!context || /^\d+[kM]$/.test(context)) &&
      (!warning || warning === 'suspected nerf'), 'model setting ' + model);
    const score = readNumber(r[2].text);
    check(score <= previous && /^\d+\.\d\d$/.test(r[2].text), 'overall score ' + model);
    previous = score;
    const dot = dots.get(id)?.match(/^(.+?) · (est\. cost · )?(≈?\$[\d.,]+) · Overall score (\d+\.\d\d)$/);
    const missingM4 = id === 'm4' && model === 'MiniMax M4' && !dots.has(id);
    check(missingM4 || (dot && dot[1] === [model, warning].filter(Boolean).join(' · ') && dot[4] === r[2].text),
      'Pareto identity ' + model);
    check(!dot?.[2] || model === 'GLM-5.4', 'new cost estimate ' + model);
    const metrics: Numbers = { rank: i + 1 };
    let short = '';
    for (const [j, [key, name]] of taskList.entries()) {
      const series = data.tasks[key].series;
      const s = series.find(x => x.k === id);
      const tip = r[j + 3].html.match(/data-tip='(.+?): ([\d.]+)× · /);
      check(s && s.tag === warning && s.name === model + (warning ? ' (' + warning + ')' : '') &&
        s.short && (!short || s.short === short) && Number.isFinite(s.final) && s.final >= 1 &&
        tip && tip[1] === s.name + ' × ' + name && Math.abs(readNumber(tip[2]) - s.final) <= 0.000551 &&
        Math.abs(readNumber(r[j + 3].text, '×') - s.final) <= 0.005051, 'judged speedup ' + model + ' ' + name);
      short = s.short;
      // "final" carries four decimal places. The visible table and tooltip round to two and three.
      metrics[key] = s.final;
      metrics[key + 'Rank'] = 1 + series.filter(v => v.final > s.final).length;
    }
    return {
      id, model, harness, lab, context, warning, score, metrics,
      short: [short, warning].filter(Boolean).join(' '),
      chart: dot ? readNumber(dot[3].replace(/^≈/, ''), '$') : undefined,
      approximate: !!dot?.[3].startsWith('≈'), estimate: !!dot?.[2],
    };
  });
  check(dots.size === entries.filter(e => e.chart !== undefined).length, 'Pareto coverage');
  for (const [model, score] of [['Claude Opus 5.5', 40], ['Kimi k3.1-pro', 10]] as const) {
    check(entries.find(e => e.model === model)?.score === score, 'ECI anchor ' + model);
  }
  return entries;
}

type Entry = ReturnType<typeof scoreboard>[number];

function completeRun(run: Entry, count: number, detail: Costs | undefined, html: string): LeaderboardRow {
  const { id, model, harness, lab, context, warning, metrics, estimate, approximate, score } = run;
  const label = [model, warning].filter(Boolean).join(' ');
  const blocked = (field: string) => field + ' for ' + model;
  const title = html.match(/<h1>(.*?) <em>([\d.]+)<\/em><\/h1><p class="lede">([^<]+)<\/p>/);
  check(title && text(title[1]) === label && readNumber(title[2]) === score &&
    title[3] === [lab, harness, context].filter(Boolean).join(' · '), blocked('summary identity'));
  const pairs = [...html.matchAll(/<dt>([^<]+)<\/dt><dd>(.*?)<\/dd>/gs)].map(m => [m[1], text(m[2])]);
  const values = Object.fromEntries(pairs);
  const cache = pairs.find(([k]) => k.startsWith('Input tokens'))?.[0].match(/^Input tokens · ([\d.]+)% cached$/);
  const wins = taskList.filter(([key]) => metrics[key + 'Rank'] === 1).length;
  check(pairs.length === 6 && cache && values['Rank'] === metrics.rank + ' / ' + count &&
    values['Best on'] === wins + ' / 8 tasks' && Number(values['Score']) === score, blocked('summary totals'));
  metrics.bestOn = wins;
  metrics.inputTokens = readNumber(values[cache[0]], ' M') * 1e6;
  metrics.outputTokens = readNumber(values['Output tokens'], ' M') * 1e6;
  metrics.cacheHit = readNumber(cache[1]);
  const printed: string = values[estimate ? 'API cost (est.)' : 'API cost'];
  check(printed && printed.startsWith('≈') === approximate && metrics.cacheHit <= 100, blocked('summary cost'));
  // M4 had an approximate total, then no published cost. The December 26
  // revision restores both plots and lists all eight costs on the summary.
  const total = run.chart === undefined ? undefined : readNumber(printed.replace(/^≈/, ''), '$');
  if (detail) {
    check(detail.total === total && ['inputTokens', 'outputTokens', 'cacheHit'].every(k => metrics[k] === detail.metrics[k]),
      blocked('cost and token totals'));
    if (id === 'm4') {
      check(lab === 'MiniMax' && harness === 'Codex' && context === '272k' && !warning && !approximate &&
        !html.includes('Estimated from total token usage and MiniMax list prices'), blocked('listed cost identity'));
    }
    Object.assign(metrics, detail.metrics);
  } else {
    const method = html.includes('Estimated from total token usage and MiniMax list prices');
    check(id === 'm4' && model === 'MiniMax M4' && (run.chart === undefined
      ? printed === '—' && !method : approximate && method), blocked('missing cost breakdown'));
  }
  const [table, extra] = tables(html);
  check(!extra && table.length === 9 && table[0].map(c => c.text).join('|') ===
    'Task|Judged|Rank|Tier|Self-best|Rounds|Hours|API cost|', blocked('summary fields'));
  for (const [key, name] of taskList) {
    const row = table.find(r => r[0].text === name);
    if (id === 'm4' && detail) {
      check(row?.[0].html === '<a href="' + key + '.html">' + name + '</a>' && row[8]?.html === '—',
        blocked(name + ' cost identity'));
    }
    const cells = row?.map(c => c.text);
    check(cells?.length === 9 && Math.abs(readNumber(cells[1], '×') - metrics[key]) <= 0.005051 &&
      cells[2] === metrics[key + 'Rank'] + ' / ' + count && /^N[01]$/.test(cells[3]) && /^\d+$/.test(cells[5]) &&
      (detail ? readNumber(cells[7], '$') === metrics[key + 'Cost'] : cells[7] === '—'), blocked(name + ' measures'));
    metrics[key + 'Tier'] = Number(cells[3][1]);
    if (cells[4] !== '—') metrics[key + 'SelfBest'] = readNumber(cells[4], '×');
    metrics[key + 'Rounds'] = readNumber(cells[5]);
    metrics[key + 'Hours'] = readNumber(cells[6], ' h');
  }
  const setting = ['10 h per task', context && context + ' context', model === 'GPT-6.2 Astra' && 'Max reasoning effort',
    warning && 'The authors suspect a performance change', estimate && 'Estimated at GLM-5.3 prices',
    approximate && 'Approximate cost from total token use', detail?.note].filter(Boolean).join(' · ');
  return {
    model, harness, agentOrg: makers.get(harness), score, setting, trials: 1, metrics,
    cost: run.chart === undefined ? undefined : preciseCost(run.chart, total!), preserveCostPrecision: true,
    link: base + 'm-' + id + '.html',
  };
}

export async function readPreview(get: (url: string) => Promise<string>): Promise<LeaderboardRow[]> {
  const scores = await get(index);
  const asOf = revision(scores);
  const runs = scoreboard(scores);
  async function sameRevision(url: string) {
    const html = await get(url);
    check(revision(html) === asOf, 'mixed page revisions');
    return html;
  }
  const costs = costRows(await sameRevision(base + 'cost.html'), runs.map(r => ({
    ...r, model: [r.model, r.warning].filter(Boolean).join(' '),
  })));
  const rows = [];
  for (const run of runs) {
    const summary = await sameRevision(base + 'm-' + run.id + '.html');
    rows.push(completeRun(run, runs.length, costs.get(run.id), summary));
  }
  check(costs.has('m4') === (asOf >= '2026-12-26'), 'MiniMax M4 pricing revision');
  if (costs.has('m4')) {
    // Preserve the earlier all-runs figures only for this unchanged set of scored runs.
    // https://github.com/AI4AI-for-Anything/AI4AI-for-Anything.github.io/blob/dc5dab5a7dc7180588d91c60aa10c49b58fa2867/blog/rsi-infra-bench/leaderboard/cost.html
    const flash = rows.find(r => r.link === base + 'm-mm.html');
    const m = flash?.metrics;
    check(flash?.model === 'MiniMax M3.1 Flash' && flash.harness === 'Codex' &&
      flash.setting === '10 h per task · 272k context' && flash.cost === 43.9 &&
      m?.allRuns === 15 && m.allRunsCost === 83.9 && m.inputTokens === 1785000000 && m.outputTokens === 16000000 &&
      m.llava === 2.3388 && m.yoco === 1.5872 && m.nanochat === 1.1268 && m.bagel_sft === 1.4935 &&
      m.r3 === 1.6165 && m['3dgs'] === 2.538 && m.slime_grpo === 1.9085 && m.slime_opd === 1.3997,
      'MiniMax M3.1 Flash cost revision');
    m.allRuns20261223 = 23;
    m.allRunsCost20261223 = 106;
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'rsi-infra-bench-preview', url: index, feed: index, harnesses: 'system', costPer: 'run',
  terms: 'The ResearchBoost-Agent team publishes the leaderboard and linked API costs on its public Preview site.',
  headline: 'The authors fit an index to eight normalized log speedups. New models can change every score. Opus 5.5 anchors 40 and Kimi K3.1 Pro anchors 10.',
  parts: Object.fromEntries(taskList.map(([key, name]) => [key, { name, group: 'Judged speedup', unit: 'speedup', better: 'higher' }])),
  stats, exactMetrics: [...Object.keys(tasks), ...Object.keys(stats).filter(k => k !== 'cost')],
  chart: {
    title: 'Relative score and API cost', x: { key: 'cost', label: 'API cost for eight tasks', unit: '$', better: 'lower' },
    y: { key: 'score', label: 'Relative score', unit: 'index', better: 'higher' },
    note: 'The chart excludes extra runs and models without a reported cost.',
  },
  async fetch() {
    return readPreview(async url => {
      if (url !== index) await delay(1000);
      return fetchText(url);
    });
  },
};
export default board;
