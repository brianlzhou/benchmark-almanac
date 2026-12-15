// CoffeeBench measures Roaster A's cumulative net income in simulated dollars over 90 days.
// Paper Tables 8 and 10 report three-seed means with Sonnet 5.5 counterparties across two agent harnesses.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';

const url = 'https://arxiv.org/html/2606.16613';

function number(s: string) {
  const v = s.replace(/\\mathbf|\\pm|[{},\s]/g, '');
  if (!/^[+-]?\d+(?:\.\d+)?$/.test(v)) throw new Error('Invalid financial result ' + s);
  return Number(v);
}

function modelConfig(name: string) {
  const m = /^(.*) \((max|high|low)\)$/.exec(name);
  if (!m) throw new Error('Unknown CoffeeBench effort for ' + name);
  return { model: m[1], setting: m[2] + ' effort, Claude Sonnet 5.5 counterparties' };
}

const board: Leaderboard = {
  benchmark: 'coffeebench-sakana',
  static: 'paper',
  url,
  feed: url,
  costPer: 'run',
  terms: PAPER_TERMS,
  headline: 'The score is Roaster A’s mean 90-day net income in simulated dollars.',
  stats: {
    revenue: { name: 'Revenue', unit: 'score', better: 'higher', note: 'Mean 90-day revenue in simulated dollars.' },
    margin: { name: 'Profit margin', unit: '%', better: 'higher' },
    actions: { name: 'Actions', unit: 'count', note: 'Mean coffee commands other than wait_for_next_day.' },
    dms: { name: 'Direct messages', unit: 'count', note: 'Mean inter-agent messages sent.' },
    llmCalls: { name: 'LLM calls', unit: 'count', note: 'Mean calls to the model API.' },
  },
  async fetch() {
    const rows: LeaderboardRow[] = [];
    const tables = paperTables(await paperHtml(url)).map(grid);
    const labels = ['Net income ($)', 'Revenue ($)', 'Margin (%)', 'Actions', 'DMs', 'LLM calls', 'API cost ($)'];
    const effort = tables.find((t) => t[0]?.join('|') === ['Model', ...labels.flatMap((x) => [x, x])].join('|'));
    const harness = tables.find((t) => t[0]?.[1] === 'Terminus-2' && t[0]?.[5] === 'mini-SWE-agent');
    if (!effort || !harness || harness[1].slice(1, 5).join('|') !== 'Net income ($)|Net income ($)|API cost ($)|API cost ($)') {
      throw new Error('Missing paper tables');
    }
    for (const [name, ...cells] of effort.slice(1)) {
      if (cells.length !== 14) throw new Error('Missing effort metrics');
      const [score, std, revenue, revenueStd, margin, marginStd, actions, actionsStd, dms, dmsStd, llmCalls, llmCallsStd, cost, costStd] = cells.map(number);
      rows.push({
        ...modelConfig(name),
        harness: 'mini-SWE-agent',
        trials: 3,
        score,
        cost,
        metrics: { std, revenue, revenueStd, margin, marginStd, actions, actionsStd, dms, dmsStd, llmCalls, llmCallsStd, costStd },
      });
    }
    for (const [name, ...cells] of harness.slice(2)) {
      if (['HeuristicRoaster', 'PassiveRoaster'].includes(name)) continue;
      const [score, std, cost, costStd] = cells.slice(0, 4).map(number);
      rows.push({ ...modelConfig(name), harness: 'Terminus-2', trials: 3, score, cost, metrics: { std, costStd } });
    }
    return checked(rows, 20);
  },
};
export default board;
