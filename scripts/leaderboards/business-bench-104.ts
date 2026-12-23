import { createHash } from 'node:crypto';
import { bodyHooks, fetchBytes } from '../lib/util.ts';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';

const url = 'https://businessbench.org/completion/104';
const groups = [
  ['all', 'All tasks', 'all', 104],
  ['accounting', 'Accounting', 'process', 30],
  ['sales', 'Sales', 'process', 12],
  ['hr', 'HR', 'process', 11],
  ['inventory', 'Inventory', 'process', 7],
  ['procurement', 'Procurement', 'process', 6],
  ['spreadsheet', 'Spreadsheet', 'category', 28],
  ['bookkeeping', 'Bookkeeping', 'category', 24],
  ['reports', 'Reports', 'category', 1],
  ['reformatting', 'Reformatting', 'category', 26],
  ['drafting', 'Drafting', 'category', 16],
  ['tooling', 'Tooling', 'category', 9],
] as const;
const providers = [
  'Google AI Studio · google/gemini-4-neon',
  'OpenAI · openai/gpt-6.3-astra',
  'Anthropic · anthropic/claude-fable-5.2',
  'Anthropic · anthropic/claude-sonnet-5.5',
  'Alibaba · deepseek/deepseek-v4.1-flash-1017',
  'Moonshot AI · moonshotai/kimi-k3.1-pro',
  'Alibaba · qwen/qwen4-35b-a3b',
];
interface Result {
  id: string; name: string; open: boolean; rank: number; passed: number; rate: number;
  median: number; cost: number | null; spend: number; met: number; required: number; ungraded: number;
}
interface View {
  id: string; label: string; kind: string; n: number; scores: Result[];
}
const fields = {
  rank: { name: 'Published rank', unit: 'count', better: 'lower' },
  passed: { name: 'Tasks passed', unit: 'count', better: 'higher' },
  rate: { name: 'Completion fraction', note: 'The published fraction before conversion to a percentage.' },
  median: { name: 'Median time', unit: 'seconds', note: 'The median includes failed attempts.' },
  cost: { name: 'Cost per pass', unit: 'usd', note: 'The publisher divides total spend by passes. No passes leaves this value undefined.' },
  spend: { name: 'Total cost', unit: 'usd' },
  met: { name: 'Checks met', unit: 'count' },
  required: { name: 'Checks required', unit: 'count' },
  ungraded: { name: 'Ungraded checks', unit: 'count' },
} satisfies Record<string, BoardStat>;
const keys = Object.keys(fields) as (keyof typeof fields)[];
function key(group: string, field: keyof typeof fields) {
  return group !== 'all' ? group + '_' + field : field === 'cost' ? 'costPerPass' : field;
}
const parts: Record<string, BoardPart> = {}, stats: Record<string, BoardStat> = {};
for (const [id, label, kind, n] of groups) {
  if (kind !== 'all') {
    parts[id] = { name: label, group: kind === 'process' ? 'Process' : 'Category',
      note: 'Completion on ' + n + (n === 1 ? ' task.' : ' tasks.') };
  }
  for (const k of keys) {
    if (id === 'all' && k === 'spend') continue;
    stats[key(id, k)] = { ...fields[k], name: (id === 'all' ? '' : label + ' · ') + fields[k].name };
  }
}

// Scale the printed decimal once. The exact source fraction stays in the corresponding measure.
const percent = (rate: number) => Number(String(rate) + 'e2');

export function business104(html: string): LeaderboardRow[] {
  const views = [...html.matchAll(/ data-views="([^"]+)"/g)];
  const routes = [...html.matchAll(/<span[^>]*>([^<>]+ · [a-z0-9-]+\/[a-zA-Z0-9.-]+)<\/span>/g)].map(m => m[1]);
  if (views.length !== 1 || JSON.stringify(routes) !== JSON.stringify(providers) ||
      !html.includes('11 Dec 2026 · 7 models · 104 file tasks · 728 attempts') ||
      !html.includes('On 11 Dec 2026 Pacific time, we ran 7 models through OpenRouter. Each got one fresh response per task, no tools, medium reasoning and a requested 32,768-token limit shared by reasoning and the final answer.') ||
      !html.includes('Median time covers all requests, including failures. Cost per pass divides all reported API charges by tasks passed.') ||
      !html.includes('We give equal pass counts the same rank')) {
    throw new Error('Review Business Bench study 104, providers or protocol');
  }
  // Only the aggregate scores in the dated report. The task lists and attempt tables stay out of the field watch.
  const aggregate = views[0][1].replaceAll('&quot;', '"').replace(/,"taskIds":\[[^\]]*\]/g, '');
  if (createHash('sha256').update(aggregate).digest('hex') !== '542eb3ff02bde9b6c10e7b24c936b616a53aac440a5ae4acb1d870ca1da46388') {
    throw new Error('Review changed Business Bench study 104 aggregates');
  }
  const data: View[] = JSON.parse(aggregate);
  for (const hook of bodyHooks) hook(url, aggregate);
  return data[0].scores.map((r, i) => {
    const metrics: Record<string, number> = {};
    for (const [j, [id, label, kind, n]] of groups.entries()) {
      const v = data[j];
      const item = v.scores.find(x => x.id === r.id);
      if (v.id !== id || v.label !== label || v.kind !== kind || v.n !== n || !item || item.name !== r.name ||
          v.scores.length !== 7 || item.rate !== item.passed / n ||
          item.rank !== 1 + v.scores.filter(x => x.passed > item.passed).length ||
          item.cost !== (item.passed === 0 ? null : item.spend / item.passed)) {
        throw new Error('Inconsistent Business Bench study 104 group ' + id);
      }
      if (id !== 'all') metrics[id] = percent(item.rate);
      for (const k of keys) {
        const value = item[k];
        if (value !== null && (id !== 'all' || k !== 'spend')) metrics[key(id, k)] = value;
      }
    }
    return {
      model: r.name, setting: providers[i].split(' · ')[0], open: r.open, trials: 104, date: '2026-12-11',
      score: percent(r.rate), cost: r.spend, metrics, preserveSourceNumbers: true, preserveCostPrecision: true,
    };
  });
}

export default {
  benchmark: 'business-bench-104', url, feed: url, static: 'paper', retainDatedRuns: true,
  terms: 'ERP.AI publishes the study without a sign-in and allows automated reads in robots.txt. This reader uses only aggregate results.',
  headline: 'Completion is the published fraction of 104 tasks passed, shown as a percentage. Each model had one response per task through OpenRouter with medium reasoning and a 32,768-token limit.',
  parts, stats, costPer: 'run',
  async fetch() {
    return business104(new TextDecoder('utf-8', { fatal: true }).decode(await fetchBytes(url, { redirect: 'error' })));
  },
} satisfies Leaderboard;
