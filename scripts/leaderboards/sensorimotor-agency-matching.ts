import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedTables } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2612.24503v1';
const testbeds = [
  ['grid', 'Gridworld-2D', 'A1.T8', '6a83b22c4bd11ec2e1d8'],
  ['rts', 'RTS-Arena', 'A1.T9', '1a9e186dd1ff2d31b00c'],
  ['phys', 'Phys-3D', 'A1.T10', '1e7f7d471558605c9fa8'],
] as const;
const levels = ['Self-discovery rate', 'Identification consistency', 'Mapping accuracy'];
const settings = ['Deterministic', 'Confounding', 'Overall'];
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {};
for (const condition of settings) {
  if (condition !== 'Overall') parts[condition] = { name: condition, group: 'All environments' };
  for (const [id, name] of testbeds) parts[id + condition] = { name: name + ' · ' + condition, group: name };
  levels.forEach((level, i) => {
    stats[condition + (i + 1)] = { name: condition + ' · ' + level, unit: 'score', better: 'higher' };
  });
}

// Table 3 gives parameter counts and API labels. The appendix uses short
// names, and reorders both models and controls independently in each table.
const shortNames = new Map([
  ['Qwen3.5-397B/17B', 'Qwen3.5-397B'], ['Qwen3.5-35B/3B', 'Qwen3.5-35B'],
  ['Qwen3.5-122B/10B', 'Qwen3.5-122B'], ['Kimi-K2.5-1T/32B', 'Kimi-K2.5'],
  ['Intern-S1-Pro-1T/22B', 'Intern-S1-Pro'], ['Intern-S2-Preview-35B', 'Intern-S2-Preview'],
  ['GLM-4.6V-106B', 'GLM-4.6V'],
]);
export function agencyRows(html: string): LeaderboardRow[] {
  const tables = publishedTables(html);
  function read(anchor: string, hash: string) {
    const found = tables.filter(t => t.anchor === anchor);
    if (found.length !== 1 || found[0].figureDigest !== hash || found[0].rows.length !== 19) {
      throw new Error('Check Sensorimotor Agency Matching ' + anchor);
    }
    const data = new Map<string, number[]>();
    for (const [label, ...cells] of found[0].rows.slice(2)) {
      if (!label || data.has(label) || cells.length !== 12 || cells.some(s => !/^(0\.\d{3}|1\.000)$/.test(s))) {
        throw new Error('Invalid sensorimotor result in ' + anchor);
      }
      data.set(label, cells.map(Number));
    }
    if (!data.delete('Human') || !data.delete('Random')) throw new Error('Missing sensorimotor controls');
    return data;
  }
  const main = read('Sx3.T3', '16925ec33e7ecf6d7a09');
  const details = testbeds.map(([key, , anchor, hash]) => ({ key, scores: read(anchor, hash) }));
  return [...main].map(([label, values]) => {
    const api = label.endsWith('-API');
    const model = label.replace(/-API$/, '');
    const short = shortNames.get(label) ?? model;
    const metrics: Record<string, number> = {};
    settings.forEach((condition, j) => {
      if (condition !== 'Overall') metrics[condition] = values[4 * j + 3];
      levels.forEach((_, i) => { metrics[condition + (i + 1)] = values[4 * j + i]; });
    });
    for (const { key, scores } of details) {
      const source = scores.get(short);
      if (!source) throw new Error('Missing or repeated sensorimotor model ' + label);
      scores.delete(short);
      settings.forEach((condition, j) => { metrics[key + condition] = source[4 * j + 3]; });
    }
    return {
      model: model === 'GPT-4o' ? 'GPT-4o (snapshot unspecified)' : model,
      setting: api ? 'API' : undefined, score: values[11], metrics,
    };
  });
}

const board: Leaderboard = {
  benchmark: 'sensorimotor-agency-matching', feed, url: feed + '#Sx3.T3', static: 'paper', terms: PAPER_TERMS,
  headline: 'Table 3 reports the average of three measures on a 0–1 scale across 150 scenarios. The appendix also gives a separate seven-measure average.',
  parts, stats,
  aliases: {
    'Qwen3.5-397B/17B': 'qwen3-5-397b-a17b', 'Qwen3.5-35B/3B': 'qwen3-5-35b-a3b',
    'Qwen3.5-122B/10B': 'qwen3-5-122b-a10b', 'Kimi-K2.5-1T/32B': 'kimi-k2-5',
    'Intern-S1-Pro-1T/22B': 'intern-s1-pro', 'GLM-4.6V-106B': 'glm-4-6v',
  },
  fetch: async () => agencyRows(await paperHtml(feed)),
};
export default board;
