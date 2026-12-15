import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { check, checked, equal, guard, num } from '../lib/boards/companion-paper.ts';

const revision = '309866f64642b864414ca2c7ff956e59e01d3317';
const base = 'https://raw.githubusercontent.com/convergence-ai/webgames/' + revision + '/analysis/outputs2/';
const files = [
  ['01_overall_success_per_model.csv', '4b6fa8a7a5d72701605c250fcef5c28d100249db7b8e00905a39b8ec346e4d54'],
  ['03_success_vs_difficulty_per_model.csv', 'fd05b24e2a09558eb4e9e88e64cf0590b14a78e367bf2282a2de0b112f4f159b'],
  ['07_model_performance_radar_data.csv', '45af94a358129d316ff3cdd6162c203d875acd3c06ab6355d2279b5bedd98b12'],
  ['11_model_category_performance.csv', '38f7b32477eaad46529d9a00f9ae2c78f12ee9300384cef2b434e96dae0f621b'],
];
const difficulty = ['easy', 'base', 'hard'];
const categories = ['adversarial_resistance', 'cognitive_abilities', 'realtime_responsiveness', 'technical_fluency', 'visual_comprehension'];
const titles = ['Easy', 'Base', 'Hard', 'Adversarial resistance', 'Cognitive abilities', 'Real-time responsiveness', 'Technical fluency', 'Visual comprehension'];
const parts = Object.fromEntries([...difficulty, ...categories].map((key, i) =>
  [key, { name: titles[i], group: i < 3 ? 'Difficulty' : 'Weighted category' }]));

function percent(s: string) {
  check(s.endsWith('%'), 'WebGames category units');
  return num(s.slice(0, -1));
}

export function parse(sources: string[]) {
  check(sources.length === files.length, 'WebGames file count');
  const [overall, levels, radar, category] = sources.map((s, i) => {
    guard(files[i][0], s, files[i][1]);
    // These four fixed files have no quoting or embedded delimiters.
    return s.trim().split(/\r?\n/).map(line => line.split(','));
  });
  equal(overall.shift(), ['model', 'overall_success_rate'], 'WebGames overall');
  equal(levels.shift(), ['model', 'difficulty', 'success_rate'], 'WebGames difficulty');
  equal(radar.shift(), ['model', ...categories], 'WebGames radar');
  equal(category.shift(), ['model', ...categories, 'Average'], 'WebGames category');
  equal([overall.length, levels.length, radar.length, category.length], [10, 30, 10, 11], 'WebGames dimensions');
  check(category.pop()?.[0] === 'Average', 'WebGames reference row');

  const rows: LeaderboardRow[] = [];
  for (const [i, [label, score]] of overall.entries()) {
    const metrics: Record<string, number> = {};
    for (const [j, name] of difficulty.entries()) {
      const [source, level, value] = levels[3 * i + j];
      equal([source, level], [label, name], 'WebGames difficulty identity');
      metrics[name] = 100 * num(value, 1);
    }
    equal([radar[i][0], category[i][0]], [label, label], 'WebGames category identity');
    for (const [j, name] of categories.entries()) {
      const value = 100 * num(radar[i][j + 1], 1);
      check(Math.abs(value - percent(category[i][j + 1])) < 0.051, 'WebGames category precision');
      metrics[name] = value;
    }
    // Category weights overlap. The published average differs from overall task success.
    metrics.categoryMean = percent(category[i][6]);
    const mode = label.match(/-(textonly|computeruse)$/)?.[1];
    const setting = mode === 'textonly' ? 'Text only' : mode === 'computeruse' ? 'Computer use' : undefined;
    const model = label === 'gpt-4o' ? 'GPT-4o (snapshot unspecified)' : label.replace(/-(textonly|computeruse)$/, '');
    rows.push({ model, setting, score: 100 * num(score, 1), metrics });
  }
  return checked(rows, 10);
}
const board: Leaderboard = {
  benchmark: 'webgames-150', static: 'paper',
  url: 'https://github.com/convergence-ai/webgames/blob/' + revision + '/README.md#results',
  feed: base + files[0][0], parts,
  terms: 'Convergence publishes aggregate results in analysis/outputs2 under Apache 2.0. This reader converts fractions to percentages.',
  headline: 'The June 2025 report gives each configuration’s overall success rate on 150 challenges. Difficulty and weighted category scores appear separately.',
  aliases: {
    'claude-3-7-sonnet-20250219': 'claude-3-7-sonnet',
    'gemini-2.5-pro-preview-05-06': 'gemini-2-5-pro-may-2025',
    'gemini-2.5-flash-preview-04-17': 'gemini-2-5-flash-apr-2025',
    'qwen2.5-vl-72b-instruct': 'qwen2-5-vl-72b',
    'qwen2.5-vl-32b-instruct': 'qwen2-5-vl-32b',
    'qwen2.5-vl-7b-instruct': 'qwen2-5-vl-7b',
  },
  stats: {
    categoryMean: { name: 'Category average', unit: '%', better: 'higher',
      note: 'The authors report the mean of the five category scores to one decimal place.' },
  },
  async fetch() { return parse(await Promise.all(files.map(([file]) => fetchText(base + file)))); },
};
export default board;
