import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { siteTable, value, checked } from '../lib/boards/project-site-tables.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const feed = 'https://djdumpling.github.io/2025/11/24/rl_envs.html';

const image = 'https://djdumpling.github.io/public/fruit_box/fruit_box_benchmark_no_rl.png';
const digest = 'b59dbdd8dafcada1efe48596177a77f3064e01148bb0e14eae89a523174a9f4c';
// Printed labels in the author's Fruit Box Bench chart, converted from percentages to normalized reward.
const labels: [string, number, number?][] = [
  ['gpt-5.2', 0.810, 0.868], ['gpt-5', 0.799, 0.835], ['qwen3-235B-thinking', 0.781, 0.846],
  ['gemini-3-pro-preview', 0.668, 0.793], ['gpt-oss-120b', 0.636, 0.724], ['claude-sonnet-4.5', 0.557, 0.693],
  ['grok-4-fast', 0.482, 0.647], ['gemini-2.5-pro', 0.435, 0.589], ['intellect-3', 0.292, 0.452],
  ['glm-4.5', 0.255, 0.346], ['kimi-k2-thinking', 0.221, 0.393], ['gpt-4.1', 0.176],
  ['gpt-4o', 0.074, 0.102], ['deepseek-v3.1-terminus', 0.018, 0.031],
  ['gemini-2.5-flash', 0.016, 0.025], ['gpt-4o mini', 0.001, 0.003],
];

const board: Leaderboard = {
  benchmark: 'fruit-box', url: 'https://djdumpling.github.io/2025/11/24/rl_envs.html#benchmarking', feed, costPer: 'run',
  terms: 'The author publishes this comparison and its chart in a public project article. The site terms apply.',
  headline: 'The author reports mean reward relative to the expert policy over three attempts on each of five seeds.',
  stats: {
    best3: { name: 'Best of three', unit: 'score', better: 'higher' },
    tableReward: { name: 'Mean reward in the cost table', unit: 'score', better: 'higher' },
    minutes: { name: 'Run time', unit: 'minutes', better: 'lower' },
    timeEfficiency: { name: 'Time efficiency', unit: 'score', better: 'higher' },
    tokensM: { name: 'Run tokens', unit: 'millions', better: 'lower' },
    tokenEfficiency: { name: 'Token efficiency', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(feed);
    if (!html.includes('avg@15') || !html.includes('first 5 seeds') || !html.includes('fruit_box_benchmark_no_rl.png'))
      throw new Error('Check Fruit Box edition');
    const rows = await checkedImageRows(image, digest, labels.map(([model, score, best3]) => ({
      model, score, trials: 15, setting: 'Text only, no tools', ...(best3 !== undefined ? { metrics: { best3 } } : {}),
    })));
    const costs = siteTable(html, 'Model|Avg Reward|Time (min)|Time Efficiency|Cost ($)|Tokens (M)|Token Efficiency');
    for (const r of rows) {
      const c = costs.find(([label]) => label.text.toLowerCase() === r.model.toLowerCase());
      if (!c) continue;
      const tableReward = value(c[1].text);
      if (Math.abs(r.score - tableReward) > 0.00101) throw new Error('Different Fruit Box run in cost table');
      r.cost = value(c[4].text.replace(/^\$/, ''));
      r.metrics = { ...r.metrics, tableReward, minutes: value(c[2].text), timeEfficiency: value(c[3].text),
        tokensM: value(c[5].text), tokenEfficiency: value(c[6].text) };
    }
    return checked(rows, 0, 1);
  },
};
export default board;
