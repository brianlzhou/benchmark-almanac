// The project leaderboard measures all 207 tasks. The seven entries in
// Table S7 are an experiment on one task per template (61 tasks).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://fbj2333.github.io/ShellOrScreen/';
const FEED = PAGE + 'data/leaderboard.json';
const groups = [
  ['current-content', 'currentContent', 'Current content', 83],
  ['accounts-settings', 'accountsSettings', 'Accounts and settings', 28],
  ['uses-agreements', 'usesAgreements', 'Uses and agreements', 47],
  ['ongoing-activities', 'ongoingActivities', 'Ongoing activities', 49],
] as const;
const conditions = [
  ['unguided', 'ablationUnguided', 'No guidance'],
  ['claude_rule', 'claudeCodeRule', 'Claude Code rule'],
  ['mypcbench_rule', 'myPcBenchRule', 'MyPCBench rule'],
  ['L1', 'reminder', 'Reminder'],
  ['L2', 'plusFacts', 'Reminder and facts'],
  ['L3', 'plusMeaning', 'Reminder, facts and intent'],
];
type Percentage = { successes: number; pct: number; n?: number };
type Model = { id: string; name: string; aliases: string[]; in_ablation: boolean };
type Entry = {
  model_id: string; overall: Percentage; step_weighted: { pct: number; rank: number };
  groups: Record<string, Percentage>; rank: number;
};
type Feed = {
  schema_version: string; benchmark: { name: string; counts: { tasks: number; models: number; templates: number } };
  models: Model[]; groups: { id: string; label: string; n_tasks: number }[];
  leaderboard: Entry[];
  ablation: { n_tasks: number; conditions: { id: string }[]; by_model: Record<string, Record<string, Percentage>> };
};
// Table 2 and Table S1 of arXiv:2612.04217. The feed includes the exact
// MiMo and DeepSeek checkpoint IDs in aliases. Table S1 confirms both.
// The last entry is GUI-Owl 1.5 Instruct, distinct from GUI-Owl 32B.
// Archived paper SHA-256 3e8726fc51cfca245cb00c1c272b510a11375702814a76c2bf939a1c45220e1a.
type Run = [alias: string, model: string, setting: string, open: boolean, successes: number];
const configs = new Map<string, Run>([
  ['claude-opus-5-5', ['claude-opus-5-5', 'Claude Opus 5.5', 'max', false, 124]],
  ['gpt-6-astra', ['gpt-6-astra', 'GPT-6 Astra', 'max', false, 108]],
  ['gpt-6-1-sol', ['gpt-6.1-sol', 'GPT-6.1 Sol', 'max', false, 101]],
  ['gemini-4-argon', ['Gemini 4 Argon', 'Gemini 4 Argon', 'high', false, 73]],
  ['gpt-5-6-terra', ['gpt-5.6-terra', 'GPT-5.6 Terra', 'max', false, 50]],
  ['gpt-5-4', ['gpt-5.4', 'GPT-5.4', 'medium', false, 45]],
  ['gpt-5', ['gpt-5', 'GPT-5', 'medium', false, 36]],
  ['gpt-5-mini', ['gpt-5-mini', 'GPT-5 mini', 'medium', false, 16]],
  ['qwen3-8-flash-next', ['Qwen/Qwen3.8-Flash-Next', 'Qwen3.8 Flash-Next', 'xhigh', true, 86]],
  ['glm-5-3-flash', ['zai-org/GLM-5.3-Flash', 'GLM-5.3 Flash', 'max', true, 71]],
  ['mimo-v2-6-flash', ['XiaomiMiMo/MiMo-V2.6-Flash-MOPD', 'MiMo-V2.6-Flash-MOPD', 'Thinking enabled', true, 70]],
  ['minimax-m3-1-flash', ['MiniMaxAI/MiniMax-M3.1-Flash', 'MiniMax-M3.1 Flash', 'max', true, 68]],
  ['deepseek-v4-1-flash', ['deepseek-ai/DeepSeek-V4.1-Flash-1017', 'DeepSeek-V4.1-Flash-1017', 'max', true, 60]],
  ['qwen3-8-27b', ['Qwen3.8-27B', 'Qwen3.8-27B', 'Thinking enabled', true, 48]],
  ['gui-owl-1-5-32b', ['mPLUG/GUI-Owl-1.5-32B-Instruct', 'GUI-Owl-1.5-32B-Instruct', '', true, 6]],
]);
// Table S6. Group counts from the authors' release/scores.csv joined with
// release/task-groups.csv for each of the two additional full-benchmark runs.
const medium = new Map<string, number[]>([
  ['gpt-6-1-sol', [83, 40.1, 18.5, 31, 13, 32, 7]],
  ['gpt-5-6-terra', [40, 19.3, 8.7, 16, 8, 13, 3]],
]);
// Table S4 medians on the 91 tasks all three models passed at max effort.
const resources = new Map<string, number[]>([
  ['gpt-6-astra', [19, 9, 65600, 1912, 67704]],
  ['gpt-6-1-sol', [21, 10, 89112, 2770, 91138]],
  ['claude-opus-5-5', [39, 19, 463165, 11321, 472794]],
]);
const resourceKeys = [
  ['medianOperations', 'Operations', 'count'], ['medianCalls', 'Model calls', 'count'],
  ['medianInputTokens', 'Input tokens', 'tokens'], ['medianOutputTokens', 'Output tokens', 'tokens'],
  ['medianTotalTokens', 'Total tokens', 'tokens'],
];
// Table S8. GPT-6.1 Sol used medium effort for this comparison (Appendix A).
const channels = new Map<string, number[]>([
  ['claude-opus-5-5', [5, 12, 1, 43, 34, 57]], ['gpt-6-1-sol', [14, 18, 1, 42, 39, 60]],
  ['qwen3-8-flash-next', [8, 13, 2, 42, 35, 56]], ['qwen3-8-27b', [14, 16, 12, 40, 34, 45]],
  ['mimo-v2-6-flash', [9, 13, 7, 46, 44, 53]], ['glm-5-3-flash', [7, 11, 6, 47, 42, 51]],
  ['deepseek-v4-1-flash', [7, 8, 1, 48, 44, 57]],
]);
const channelKeys = [
  ['unguidedShellOnly', 'Shell only without guidance'], ['claudeCodeShellOnly', 'Shell only with Claude Code rule'],
  ['myPcBenchShellOnly', 'Shell only with MyPCBench rule'], ['unguidedMouseKeyboard', 'Mouse or keyboard without guidance'],
  ['claudeCodeMouseKeyboard', 'Mouse or keyboard with Claude Code rule'], ['myPcBenchMouseKeyboard', 'Mouse or keyboard with MyPCBench rule'],
];
function percentage(n: number, total: number) {
  if (!Number.isSafeInteger(n) || n < 0 || n > total) throw new Error('Invalid ShellOrScreen count');
  return Math.round(1000 * n / total) / 10;
}
function check(r: Percentage, total: number, ablation = false) {
  if ((!ablation && r.n !== total) || (r.n !== undefined && r.n !== total) ||
      percentage(r.successes, total) !== r.pct) throw new Error('ShellOrScreen percentage does not match count');
  return r.pct;
}
function withParts(passed: number, sws: number, byGroup: number[]) {
  if (!Number.isFinite(sws) || sws < 0 || sws > percentage(passed, 207) ||
      byGroup.reduce((x, y) => x + y, 0) !== passed) throw new Error('Inconsistent ShellOrScreen totals');
  const metrics: Record<string, number> = { overallSuccesses: passed, stepWeighted: sws };
  groups.forEach(([, key, , n], i) => {
    metrics[key] = percentage(byGroup[i], n);
    metrics[key + 'Successes'] = byGroup[i];
  });
  return metrics;
}
export default {
  benchmark: 'shell-or-screen-benchmark',
  url: PAGE + '?tab=leaderboard',
  feed: FEED,
  terms: 'The ShellOrScreen authors publish the leaderboard and release files. Supplementary Tables S1, S4, S6 and S8 of arXiv:2612.04217 provide settings, resources and further results under CC BY 4.0.',
  headline: 'Success measures all 207 tasks. The authors also report step-weighted success and two additional medium-effort runs. Prompt comparisons cover 61 representative tasks. The 91-task resource medians cover only tasks all three compared models passed.',
  aliases: {
    'MiMo-V2.6-Flash-MOPD': 'mimo-v2-6-flash-mopd',
    'DeepSeek-V4.1-Flash-1017': 'deepseek-v4-1-flash-1017',
    'Qwen3.8-27B': 'qwen-3-8-27b',
  },
  parts: Object.fromEntries(groups.map(([, k, name, n]) => [k, { name: name + ' (' + n + ')', group: 'Task group', unit: '%' }])),
  exactMetrics: resourceKeys.map(([key]) => key),
  stats: {
    overallSuccesses: { name: 'Tasks passed out of 207', unit: 'count', better: 'higher' },
    stepWeighted: { name: 'Step-weighted success', unit: '%', better: 'higher' },
    successRank: { name: 'Success rank', unit: 'count', better: 'lower' },
    stepRank: { name: 'Step-weighted success rank', unit: 'count', better: 'lower' },
    ...Object.fromEntries(groups.map(([, k, name, n]) => [k + 'Successes', { name: name + ' passed out of ' + n, unit: 'count', better: 'higher' }])),
    ...Object.fromEntries(conditions.flatMap(([, key, label]) => [
      [key, { name: label + ' on 61 tasks', unit: '%', better: 'higher' }],
      [key + 'Successes', { name: label + ' passed out of 61', unit: 'count', better: 'higher' }],
    ])),
    ...Object.fromEntries(channelKeys.map(([k, label]) => [k, { name: label + ' on 61 tasks', unit: 'count' }])),
    ...Object.fromEntries(resourceKeys.map(([k, label, unit]) => [k, {
      name: label + ' (median on 91 shared successes)', unit, better: 'lower',
    }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const d = await fetchJson<Feed>(FEED);
    const models = new Map(d.models.map(r => [r.id, r]));
    const seen = new Set<string>();
    const ab = d.ablation;
    if (d.schema_version !== '1.0.0' || d.benchmark.name !== 'ShellOrScreen' || d.benchmark.counts.tasks !== 207 ||
        d.benchmark.counts.templates !== 61 || d.benchmark.counts.models !== models.size || d.models.length !== models.size ||
        d.leaderboard.length !== models.size || ab.n_tasks !== 61 || ab.conditions.length !== 6 ||
        !conditions.every(([id]) => ab.conditions.some(r => r.id === id)) ||
        d.groups.length !== groups.length || !groups.every(([id, , name, n]) =>
          d.groups.some(g => g.id === id && g.label === name && g.n_tasks === n))) {
      throw new Error('ShellOrScreen edition changed');
    }
    const out: LeaderboardRow[] = [];
    for (const entry of d.leaderboard) {
      const id = entry.model_id;
      const source = models.get(id);
      const cfg = configs.get(id);
      if (!source?.name || seen.has(id) || Object.keys(entry.groups).length !== groups.length ||
          cfg && (!source.aliases.includes(cfg[0]) || entry.overall.successes !== cfg[4])) {
        throw new Error('ShellOrScreen model or paper result changed');
      }
      seen.add(id);
      const score = check(entry.overall, 207);
      const metrics = withParts(entry.overall.successes, entry.step_weighted.pct, groups.map(([key, , , n]) => {
        const r = entry.groups[key];
        check(r, n);
        return r.successes;
      }));
      for (const [key, rank] of [['successRank', entry.rank], ['stepRank', entry.step_weighted.rank]] as const) {
        if (!Number.isSafeInteger(rank) || rank < 1 || rank > models.size) throw new Error('Invalid ShellOrScreen rank');
        metrics[key] = rank;
      }
      const model = cfg?.[1] ?? source.name;
      const row: LeaderboardRow = { model, score, metrics };
      if (cfg) row.open = cfg[3];
      if (cfg?.[2]) row.setting = cfg[2];
      if (id === 'qwen3-8-27b') row.params = 27;
      if (id === 'gui-owl-1-5-32b') row.params = 32;
      const subset = resources.get(id);
      if (subset) resourceKeys.forEach(([key], i) => { metrics[key] = subset[i]; });
      out.push(row);
      const comparison = medium.get(id);
      let experiment = metrics;
      if (comparison) {
        const [passed, value, sws, ...counts] = comparison;
        if (value !== percentage(passed, 207)) throw new Error('Invalid medium-effort supplement');
        const additional = withParts(passed, sws, counts);
        out.push({ model, open: row.open, score: value, setting: 'medium', metrics: additional });
        if (id === 'gpt-6-1-sol') experiment = additional;
      }
      const runs = ab.by_model[id];
      const counts = channels.get(id);
      if (source.in_ablation !== Boolean(runs) || (counts && !runs)) throw new Error('ShellOrScreen ablation scope changed');
      if (runs) {
        for (const [code, key] of conditions) {
          experiment[key] = check(runs[code], 61, true);
          experiment[key + 'Successes'] = runs[code].successes;
        }
        if (counts) channelKeys.forEach(([key], i) => { experiment[key] = counts[i]; });
      }
    }
    if (![...configs.keys(), ...Object.keys(ab.by_model)].every(k => seen.has(k)) ||
        new Set(out.map(r => JSON.stringify([r.model, r.setting]))).size !== out.length) {
      throw new Error('Missing or repeated ShellOrScreen configuration');
    }
    return out;
  },
} satisfies Leaderboard;
