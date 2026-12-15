// The SLDBench "All Tasks" view takes eight equally weighted task means.
// Its code pads unreported attempts to five with -1, including missing
// tasks. Keep the observed run count visible. Never evaluate solution text.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const base = 'https://linhaowei1.github.io/scaling_law_discovery/';
const tasks = [
  ['parallel', 'parallel', 'Parallel'],
  ['vocab', 'vocab_size', 'Vocabulary'],
  ['sft', 'sft', 'SFT'],
  ['domain_mixture', 'domain_mix', 'Domain mixture'],
  ['moe', 'moe', 'MoE'],
  ['data_constrained', 'd_constrain', 'Data-constrained'],
  ['lr_bsz', 'lr_bsz', 'Learning rate and batch size'],
  ['easy_question', 'u_shape', 'U-shaped'],
];
const harnesses = new Map([
  ['openhands', 'OpenHands'], ['codex', 'CodeX'], ['aider', 'Aider'], ['goose', 'Goose'],
  ['gemini-cli', 'Gemini-CLI'], ['mini-swe-agent', 'Mini-SWE-Agent'], ['terminus-2', 'Terminus-2'],
  ['opencode', 'OpenCode'], ['claude-code', 'Claude Code'], ['SLDAgent', 'SLDAgent'],
]);
const stats: Record<string, BoardStat> = {
  bestMean: { name: 'Mean of task maxima', better: 'higher', unit: 'score' },
  observed: { name: 'Reported runs', unit: 'count' },
  padding: { name: 'Unreported attempts scored as −1', unit: 'count' },
};
for (const [, key, name] of tasks) {
  stats[key + 'Max'] = { name: name + ' maximum R²', unit: 'score', better: 'higher' };
  stats[key + 'Min'] = { name: name + ' minimum R²', unit: 'score', better: 'higher' };
  stats[key + 'Observed'] = { name: name + ' reported runs', unit: 'count' };
}
const average = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const format = (v: number) => Number(v.toFixed(4));

const board: Leaderboard = {
  benchmark: 'sldbench', url: base, feed: base + 'data/parallel_scaling_law.jsonl', stats, harnesses: 'system',
  terms: 'The authors publish eight JSONL files on the SLDBench leaderboard. The paper reports the original results in Tables 2 and 3 of arXiv:2507.21184.',
  headline: 'Mean R² across eight equally weighted tasks. The leaderboard scores each unreported attempt as −1 until each task has five scores. Reported runs count the available records.',
  parts: Object.fromEntries(tasks.map(([, key, name]) => [key, { name, group: 'Scaling law task' }])),
  aliases: {
    'gemini-3-pro-preview': 'gemini-3-pro', 'gemini-3-flash-preview': 'gemini-3-flash',
    'claude-haiku-4-5-20251001': 'claude-haiku-4-5', 'claude-sonnet-4-5-20250929': 'claude-sonnet-4-5',
  },
  async fetch() {
    const html = await fetchText(base);
    if (!html.includes('const TARGET_RUNS = isHuman ? 1 : 5') || !html.includes('r2: -1.0') ||
        !html.includes('mean_r2: agg.totalMeanR2 / agg.tasks.length') ||
        !html.includes('max_r2: agg.totalMaxR2 / agg.tasks.length') ||
        !tasks.every(([id]) => html.includes(id + '_scaling_law:'))) throw new Error('SLDBench: changed ranking rules');
    type Group = { id: string; agent: string; runs: number[][] };
    const groups = new Map<string, Group>();
    for (const [index, [id]] of tasks.entries()) {
      const task = id + '_scaling_law';
      const data = await fetchText(base + 'data/' + task + '.jsonl');
      const records = data.split(/\r?\n/).filter(line => line.trim());
      if (records.length < 116) throw new Error('SLDBench: incomplete ' + task);
      for (const line of records) {
        const r = JSON.parse(line);
        if (r.agent_name === 'human' && r.model_name === 'human') continue;
        if (r.task !== task || typeof r.model_name !== 'string' || !r.model_name || !harnesses.has(r.agent_name) ||
            !Number.isFinite(r.reward_r2) || r.reward_r2 > 1 || r.reward_r2 < -1) throw new Error('SLDBench: invalid ' + task + ' result');
        const key = JSON.stringify([r.agent_name, r.model_name]);
        if (!groups.has(key)) groups.set(key, { id: r.model_name, agent: r.agent_name, runs: tasks.map(() => []) });
        if (groups.get(key)!.runs[index].push(r.reward_r2) > 5) throw new Error('SLDBench: unexpected run count');
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const { id, agent, runs } of groups.values()) {
      const observed = runs.flat().length;
      const metrics: Record<string, number> = { observed, padding: 40 - observed };
      const means: number[] = [], maxima: number[] = [];
      for (const [index, [, key]] of tasks.entries()) {
        const values = runs[index];
        metrics[key + 'Observed'] = values.length;
        while (values.length < 5) values.push(-1);
        const mean = average(values);
        means.push(mean);
        maxima.push(Math.max(...values));
        metrics[key] = format(mean);
        metrics[key + 'Max'] = format(Math.max(...values));
        metrics[key + 'Min'] = format(Math.min(...values));
      }
      metrics.bestMean = format(average(maxima));
      const reasoning = id === 'DeepSeek-V3.2-reasoning';
      const model = reasoning ? 'DeepSeek-V3.2' : id === 'gemini-2.5-flash' ? 'Gemini 2.5 Flash (snapshot unspecified)' : id;
      rows.push({ model, setting: reasoning ? 'reasoning' : undefined, harness: harnesses.get(agent), score: format(average(means)), metrics });
    }
    return checked(rows, 26);
  },
};
export default board;
