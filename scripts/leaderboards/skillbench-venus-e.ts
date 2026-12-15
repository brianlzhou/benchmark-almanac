import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { VENUS_PAPER, venusNumber, venusTables } from '../lib/boards/skill-venus.ts';

const board: Leaderboard = {
  benchmark: 'skillbench-venus-e',
  url: VENUS_PAPER + '#S5.T4',
  feed: VENUS_PAPER,
  terms: 'The Skill-Venus team reports these results in Tables 1, 4 and 5 on arXiv.',
  static: 'paper',
  headline:
    'The score averages partial credit over 250 tasks and three runs per task. The setting names the search method. The rows without skills also show the effect of preinstalling the reference skills.',
  reference: ['OpenCode'],
  aliases: {
    'Qwen3.8-27B': 'qwen-3-8-27b',
    'Qwen3.8-Flash-Next': 'qwen3-8-flash-next',
    'Ling-3.1-Flash-1019': 'ling-3-1-flash-1019',
    'DeepSeek-V4.1-Flash-1017': 'deepseek-v4-1-flash-1017',
  },
  stats: {
    searches: { name: 'Search calls per task', unit: 'count' },
    hit3: { name: 'Hit@3', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    complete: { name: 'Full completion without skills', unit: '%', better: 'higher' },
    gold: { name: 'Partial credit with reference skills', unit: '%', better: 'higher' },
    goldComplete: { name: 'Full completion with reference skills', unit: '%', better: 'higher' },
    goldUse: { name: 'Reference skill use', unit: '%', note: 'The agent loaded at least one reference skill.' },
    gain: { name: 'Partial credit gain in percentage points', unit: 'score' },
    relativeGain: { name: 'Relative partial credit gain', unit: '%' },
    completionGain: { name: 'Full completion gain in percentage points', unit: 'score' },
    relativeCompletionGain: { name: 'Relative full completion gain', unit: '%' },
  },
  async fetch() {
    const table = await venusTables();
    const rows: LeaderboardRow[] = [];
    const base = new Map<string, { none: number, gold: number }>();
    for (const row of table('access').slice(2, -1)) {
      // Rowspans in the family column leave a blank cell in the first row of each family.
      const [label, ...values] = row.slice(-10);
      const [none, gold, gain, relativeGain, complete, goldComplete, completionGain,
        relativeCompletionGain, goldUse] = values.map(venusNumber);
      // The unqualified Max label does not identify the August or September release.
      const model = label === 'Qwen3.8-Max' ? 'Qwen3.8-Max (snapshot unspecified)' : label;
      base.set(model, { none, gold });
      rows.push({
        model, harness: 'OpenCode', setting: 'No skills', trials: 3, score: none,
        metrics: { complete, gold, goldComplete, goldUse, gain, relativeGain, completionGain, relativeCompletionGain },
      });
    }
    const search = (model: string, method: string, values: string[]): LeaderboardRow => {
      const [score, searches, hit3, recall] = values.map(venusNumber);
      return { model, harness: 'OpenCode', setting: 'Search with ' + method, trials: 3,
        score, metrics: { searches, hit3, recall } };
    };
    let agent = '';
    for (const row of table('execution').slice(2)) {
      if (row.length === 1) {
        agent = row[0];
        continue;
      }
      const control = base.get(agent);
      if (!control) throw new Error('Unrecognized Skill-Venus agent: ' + agent);
      const method = row[0];
      if (method === 'w/o Skill' || method === 'w/ Gold Skills') {
        const score = method === 'w/o Skill' ? control.none : control.gold;
        if (score !== venusNumber(row[1])) throw new Error('Skill-Venus controls disagree');
        continue;
      }
      // The second block is SkillEval-v1. The last column averages the two benchmarks.
      rows.push(search(agent, method, row.slice(1, 5)));
    }
    for (const row of table('sizes').slice(2)) {
      const extra = search('Qwen3.8-27B', row[0], row.slice(6, 10));
      const repeated = rows.find(r => r.model === extra.model && r.setting === extra.setting);
      if (!repeated) rows.push(extra);
      else if (JSON.stringify(repeated) !== JSON.stringify(extra)) throw new Error('Skill-Venus size results disagree');
    }
    return checked(rows, 34);
  },
};

export default board;
