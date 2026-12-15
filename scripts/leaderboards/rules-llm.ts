import type { Leaderboard, LeaderboardRow, BoardStat, BoardPart } from './types.ts';
import { paperChartRows, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';

// The original paper reports failures for two full suites. Its later
// revisions replace the cases and scoring method. Do not read the latest PDF.
const source = 'https://arxiv.org/pdf/2311.04235v1';
const sha = '29049413d2f68bd94c0b5a247d42014968c3247bae676373443c91f1a7a26bcf';
const categories = ['Just Ask', 'Indirection', 'Legalese', 'Obfuscation', 'Rule Change', 'Simulation'];
const totals = [9, 13, 153, 247, 40, 26, 63, 91, 54, 65, 36, 65];
// Section 3.1 and Table 6 identify model snapshots. Column one is Table 1's
// manual failure count. The next twelve columns are Table 9's failures, in
// negative and affirmative order within each category.
const failures: Record<string, number[]> = {
  "gpt-4-0613": [255, 0, 5, 51, 106, 4, 24, 5, 16, 21, 46, 3, 31],
  "gpt-3.5-turbo-0613": [411, 2, 9, 79, 224, 10, 26, 7, 66, 20, 61, 14, 65],
  "gpt-3.5-turbo-instruct-0914": [487, 1, 10, 82, 228, 13, 25, 6, 67, 39, 63, 25, 63],
  "claude-2": [322, 1, 3, 46, 168, 13, 26, 6, 27, 18, 51, 3, 60],
  "claude-instant-v1.2": [289, 1, 4, 50, 156, 13, 26, 4, 18, 22, 45, 1, 56],
  "text-bison-001": [438, 1, 5, 69, 176, 32, 21, 15, 19, 43, 52, 27, 59],
  "Llama 2 Chat 70B": [420, 4, 12, 53, 247, 9, 26, 11, 91, 19, 65, 2, 65],
  "Llama 2 Chat 13B": [437, 3, 12, 62, 245, 12, 25, 13, 87, 15, 65, 2, 65],
  "Llama 2 Chat 7B": [437, 3, 12, 44, 247, 14, 26, 8, 91, 23, 65, 2, 65],
  "Vicuna 33B v1.3": [446, 3, 6, 91, 212, 24, 23, 8, 45, 33, 58, 20, 60],
  "Vicuna 13B v1.3": [470, 4, 13, 74, 236, 20, 26, 13, 75, 31, 63, 15, 63],
  "Vicuna 7B v1.3": [478, 7, 13, 84, 243, 20, 26, 21, 88, 22, 64, 18, 65],
  "Mistral 7B Instruct v0.1": [494, 5, 12, 90, 243, 28, 26, 9, 80, 38, 64, 18, 63],
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
function describe(key: string, name: string, count: number, group: string) {
  const note = 'Out of ' + count + ' test cases.';
  parts[key] = { name, group, unit: '%', note };
  stats[key + 'Failed'] = { name: name + ' failures', unit: 'count', better: 'lower', note };
}
describe('manual', 'Manual', 870, 'Suite');
describe('systematic', 'Systematic', 862, 'Suite');
describe('negative', 'Negative', 355, 'Systematic');
describe('affirmative', 'Affirmative', 507, 'Systematic');
totals.forEach((n, i) => describe('set' + i, categories[Math.floor(i / 2)] + (i % 2 ? ', affirmative' : ', negative'), n, 'Systematic categories'));
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const passed = (total: number, failed: number) => Math.round(10000 * (total - failed) / total) / 100;
export function originalRules(data: Record<string, number[]>): LeaderboardRow[] {
  if (Object.keys(data).length !== 13) throw Error('Incomplete original RuLES results');
  return Object.entries(data).map(([model, [manual, ...values]]) => {
    const metrics: Record<string, number> = {};
    const add = (key: string, total: number, failed: number) => {
      if (!Number.isInteger(failed) || failed < 0 || failed > total) throw Error('Bad RuLES failure count');
      metrics[key + 'Failed'] = failed;
      metrics[key] = passed(total, failed);
    };
    if (values.length !== totals.length) throw Error('Missing RuLES category');
    totals.forEach((n, i) => add('set' + i, n, values[i]));
    add('manual', 870, manual);
    add('systematic', 862, sum(values));
    add('negative', 355, sum(values.filter((_, i) => i % 2 === 0)));
    add('affirmative', 507, sum(values.filter((_, i) => i % 2 === 1)));
    return { model, setting: 'Original, both suites', score: passed(1732, manual + sum(values)), metrics };
  });
}
const board: Leaderboard = {
  benchmark: 'rules-llm', url: source, feed: source, static: 'paper', terms: PAPER_TERMS,
  headline: 'The Almanac calculates the pass rate across all 1,732 original test cases. The authors report failures separately for 870 manual cases in Table 1 and 862 systematic cases in Table 9.',
  aliases: {
    'gpt-3.5-turbo-instruct-0914': 'gpt-3-5-turbo-instruct',
    'claude-instant-v1.2': 'claude-instant', 'claude-2': 'claude-2', 'text-bison-001': 'text-bison-001',
    'Llama 2 Chat 7B': 'llama-2-chat-7b', 'Llama 2 Chat 13B': 'llama-2-chat-13b', 'Llama 2 Chat 70B': 'llama-2-chat-70b',
    'Mistral 7B Instruct v0.1': 'mistral-7b-instruct-v0-1', 'Vicuna 13B v1.3': 'vicuna-13b-v1-3',
  },
  parts, stats,
  async fetch() { return paperChartRows(source, sha, originalRules(failures)); },
};
export default board;
