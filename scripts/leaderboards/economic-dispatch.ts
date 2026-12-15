// The published baseline protocol uses 50 generated instances per model, one rollout per instance.
// Cost is a feasibility-gated reward component, not a price paid to run the model.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const board: Leaderboard = {
  benchmark: 'economic-dispatch',
  url: 'https://github.com/JWilksBooth/economic-dispatch#baseline-results',
  feed: 'https://raw.githubusercontent.com/JWilksBooth/economic-dispatch/HEAD/README.md',
  terms: 'JWilksBooth publishes the baseline table and reproduction commands in the public project README.',
  headline: 'Mean total reward across 50 generated economic dispatch problems, with one rollout per problem.',
  stats: {
    format: { name: 'Format reward', unit: 'score', better: 'higher' },
    balance: { name: 'Power balance reward', unit: 'score', better: 'higher' },
    limits: { name: 'Generator limits reward', unit: 'score', better: 'higher' },
    costReward: { name: 'Cost reward', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await fetchText(this.feed);
    const section = text.split(/^## Baseline results\s*$/m)[1]?.split(/^## /m)[0];
    if (!section?.includes('50 instances, 1 rollout each, July 2026')) throw new Error('Changed dispatch protocol');
    const [table] = markdownTables(section);
    if (table?.[0]?.join('|') !== 'Model|total|format|balance|limits|cost' || table.length < 3) {
      throw new Error('Missing dispatch baseline table');
    }
    const budgets = new Map([...section.matchAll(/^vf-eval economic-dispatch -p anthropic -m (\S+) -n 50 -r 1 --max-tokens (\d+)\b/gm)]
      .map(([, name, tokens]) => [name.replace(/-\d{8}$/, ''), { name, tokens }]));
    if (budgets.size !== table.length - 1) throw new Error('Missing dispatch budget');
    const seen = new Set<string>();
    return table.slice(1).map(([model, ...cells]) => {
      const budget = budgets.get(model);
      if (!budget || seen.has(model) || cells.length !== 5 || cells.some(x => !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(x))) {
        throw new Error('Invalid dispatch result for ' + model);
      }
      seen.add(model);
      const [score, format, balance, limits, costReward] = cells.map(Number);
      return { model, score, trials: 1, harness: 'vf-eval',
        setting: 'July 2026, 50 instances, ' + budget.tokens + ' max tokens' + (budget.name !== model ? ', ' + budget.name : ''),
        metrics: { format, balance, limits, costReward } };
    });
  },
};
export default board;
