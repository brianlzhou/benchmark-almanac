// FANToM: A Benchmark for Stress-testing Machine Theory of Mind in Interactions (EMNLP 2023).
// Reads the Latest Results Markdown table from skywalker023/fantom README.md.
// Headline is the strict All accuracy (%) across all Theory of Mind questions per conversation.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/skywalker023/fantom/main/README.md';

const board: Leaderboard = {
  benchmark: 'fantom',
  url: 'https://github.com/skywalker023/fantom',
  feed: FEED,
  aliases: {
    'Llama-3-70b-chat-hf': 'llama-3-70b',
    'Llama-3-8B-chat-hf': 'llama-3-8b',
    'Mixtral-8x22B-Inst-v0.1': 'mixtral-8x22b',
    'Mixtral-8x7B-Inst-v0.1': 'mixtral-8x7b',
    'Gemma 7B Instruct': 'gemma-7b',
  },
  terms: 'The FANToM authors publish the benchmark and leaderboard at https://github.com/skywalker023/fantom.',
  headline: 'All-question accuracy (%) requiring consistent answers across belief, answerability, and information-access probes.',
  parts: {
    allStar: { name: 'All* (strict with BeliefQ choice)', group: 'Overall', unit: '%' },
    beliefChoice: { name: 'BeliefQ choice', group: 'Belief', unit: '%' },
    beliefDist: { name: 'BeliefQ distractor', group: 'Belief', unit: '%' },
    beliefTokenF1: { name: 'BeliefQ token F1', group: 'Belief', unit: '%' },
    answerabilityAll: { name: 'AnswerabilityQ all', group: 'Answerability', unit: '%' },
    answerabilityList: { name: 'AnswerabilityQ list', group: 'Answerability', unit: '%' },
    answerabilityYn: { name: 'AnswerabilityQ yes/no', group: 'Answerability', unit: '%' },
    infoAccessAll: { name: 'Info-AccessQ all', group: 'Information access', unit: '%' },
    infoAccessList: { name: 'Info-AccessQ list', group: 'Information access', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const start = lines.findIndex((l) => /\|\s*Model\s*\|\s*All\*\s*\|\s*All\s*\|/i.test(l));
    if (start === -1) throw new Error('FANToM Latest Results table missing');
    const keys = [
      'allStar',
      'beliefChoice',
      'beliefDist',
      'beliefTokenF1',
      'answerabilityAll',
      'answerabilityList',
      'answerabilityYn',
      'infoAccessAll',
      'infoAccessList',
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (let i = start + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 11) continue;
      const model = cells[0];
      const allScore = num(cells[2]);
      if (!model || allScore === undefined) continue;
      const metrics: Record<string, number> = {};
      const colIdxs = [1, 3, 4, 5, 6, 7, 8, 9, 10];
      keys.forEach((k, idx) => {
        const v = num(cells[colIdxs[idx]]);
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model, score: allScore, metrics });
    }
    if (rows.length < 12) throw new Error(`FANToM expected at least 12 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
