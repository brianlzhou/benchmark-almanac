// AppWorld's live feed reports TGC for each complete test split. SGC, interactions and difficulty
// scores are secondary metrics. Model tooltips identify snapshots; method names identify harnesses.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchJson } from '../util.ts';

const FEED = 'https://raw.githubusercontent.com/StonyBrookNLP/appworld-leaderboard/main/experiments/outputs/_leaderboard.json';
type Track = 'test-normal' | 'test-challenge';
type Result = { task_goal_completion: number; scenario_goal_completion: number; interactions: number };
type Entry = { llm: { name: string; tooltip: string }; method: { name: string }; date: string; url?: string } &
  Partial<Record<'test_normal' | 'test_challenge', Record<string, Result>>>;

// A submission can train its own variant. Its score belongs to that variant alone.
export function appworldFineTune(r: Pick<Entry, 'llm' | 'method'>): string | undefined {
  const { name, tooltip } = r.llm;
  if (!tooltip?.startsWith(name + ' ') || !/^fine[- ]?tuned (?:on|with) .+/i.test(tooltip.slice(name.length + 1))) return;
  return name + ' (' + r.method.name + ' finetuned)';
}

export function appworldBoard(track: Track): Leaderboard {
  return {
    benchmark: `appworld-${track}`,
    url: 'https://appworld.dev/appworld/leaderboard', feed: FEED,
    harnesses: 'system',
    // Appendix E.7, footnotes 39 and 40, uses these exact Together AI identifiers.
    aliases: {
      'meta-llama/Llama-3-70b-chat-hf': 'llama-3-70b',
      'deepseek-ai/deepseek-coder-33b-instruct': 'deepseek-coder-33b',
    },
    terms: 'The authors publish this public results feed; source licensing and attribution requirements apply.',
    stats: {
      scenarioGoalCompletion: {
        name: 'Scenario goal completion', unit: '%', better: 'higher',
        note: 'Percentage of scenarios where the agent passes every evaluation test for every task variant in the scenario.',
      },
      interactions: {
        name: 'Environment interactions per task', unit: 'count',
        note: 'Average number of environment interactions, or code executions, per task.',
      },
    },
    async fetch() {
      const rows: LeaderboardRow[] = [];
      const split = track === 'test-normal' ? 'test_normal' : 'test_challenge';
      for (const r of await fetchJson<Entry[]>(FEED)) {
        const results = r[split], all = results?.all;
        if (!all || !Number.isFinite(all.task_goal_completion)) continue;
        const tip = r.llm.tooltip ?? '';
        let model = /^(?:[\w.-]+\/)?[\w.-]+$/.test(tip) && tip !== 'openai' ? tip : r.llm.name;
        model = appworldFineTune(r) ?? model;
        if (/^(?:gpt[- ]?4o(?:[- ]mini)?|gpt[- ]?4(?:[- ]turbo)?|gemini[- ]?1\.5[- ]?(?:pro|flash)|claude[- ]?3\.5[- ]?sonnet)$/i.test(model)) model += ' (snapshot unspecified)';
        const metrics: Record<string, number> = {};
        if (Number.isFinite(all.scenario_goal_completion)) metrics.scenarioGoalCompletion = all.scenario_goal_completion;
        if (Number.isFinite(all.interactions)) metrics.interactions = all.interactions;
        for (const [level, v] of Object.entries(results!)) {
          if (level !== 'all' && Number.isFinite(v.task_goal_completion)) metrics[level.replace(/\s+/g, '')] = v.task_goal_completion;
        }
        rows.push({ model, score: all.task_goal_completion, harness: r.method.name, date: r.date, link: r.url?.startsWith('https://') && r.url !== 'https://appworld.dev' ? r.url : undefined, metrics });
      }
      if (!rows.length) throw new Error(`AppWorld ${track}: no TGC rows`);
      return rows;
    },
  };
}
