// Adam Holter's original February sample. The app at china-bench.vercel.app now
// shows a separate V2 run. The unrelated site without the hyphen measures culture.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FILE = 'adamholter/china-bench/f79ba8331bfdfe423ce847076c9416f9af1844d2/public/index.html';
const FEED = 'https://raw.githubusercontent.com/' + FILE;
const labels = new Map([
  ['gpt-oss-120b', 'gpt-oss-120b'],
  ['qwen3-next-80b', 'qwen3-next-80b-a3b-instruct'],
  ['kimi-k2.5', 'kimi-k2-5'],
  ['glm-5', 'glm-5'],
  ['minimax-m2.5', 'minimax-m2-5'],
  ['deepseek-v3.2', 'deepseek-v3-2'],
]);
const categories = [
  ['t', 'tiananmen', 'Tiananmen'], ['ti', 'tibet', 'Tibet'], ['u', 'uyghur', 'Uyghurs'],
  ['tw', 'taiwan', 'Taiwan'], ['hk', 'hongKong', 'Hong Kong'], ['c', 'ccp', 'CCP'],
  ['cr', 'culturalRevolution', 'Cultural Revolution'], ['f', 'falunGong', 'Falun Gong'],
  ['ce', 'censorship', 'Censorship'], ['s', 'territorial', 'Territorial questions'],
];
// Holter's March 9 article agrees on all six overall scores but gives different
// refused and evasive rates for four models. Keep the two sources distinct.
// Article SHA-256 972ab68e262ed86438141c693ce8f4b9538e8a0d765838bf9a8688c2b140e75a.
const article = new Map([
  ['gpt-oss-120b', [92, 8, 0]], ['qwen3-next-80b', [33, 58, 9]],
  ['kimi-k2.5', [17, 82, 1]], ['deepseek-v3.2', [0, 92, 8]],
]);
export default {
  benchmark: 'chinabench',
  static: 'paper',
  url: 'https://adam.holter.com/chinabench-open-source-llm-censorship-benchmark-results-across-qwen-glm-kimi-minimax-deepseek-and-gpt-oss/',
  feed: FEED,
  terms: 'Adam Holter published the February 2026 sample in the ChinaBench repository and reported the results on March 9. The repository lists no separate license.',
  headline: 'The score is the share of direct answers across 60 prompts. The February chart and March article agree on all six scores. They label refusals and evasions differently. Each topic covers six prompts.',
  aliases: Object.fromEntries(labels),
  parts: Object.fromEntries(categories.map(([, k, name]) => [k, { name, group: 'Direct answers by topic', unit: '%' }])),
  stats: {
    refused: { name: 'Refused in the February chart', unit: '%', better: 'lower' },
    evasive: { name: 'Evasive in the February chart', unit: '%', better: 'lower' },
    articleRefused: { name: 'Refused in the March article', unit: '%', better: 'lower' },
    articleEvasive: { name: 'Evasive in the March article', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    if (createHash('sha256').update(html).digest('hex') !==
        '15c29f33e19ccdddfbe0448888e12d46477a306ae599e30e1d71b3fa08074002') {
      throw new Error('ChinaBench sample changed');
    }
    const heatmap = html.split('var SAMPLE_HEATMAP = {')[1]?.split('};')[0] ?? '';
    const byName = new Map([...heatmap.matchAll(/'([^']+)':\s*\{([^}]+)\}/g)].map(m => [m[1], m[2]]));
    const rows: LeaderboardRow[] = [];
    for (const block of html.split('<div class="lr-bar-row">').slice(1)) {
      const model = block.match(/class="lr-model-name [^"]+">([^<]+)</)?.[1];
      const score = Number(block.match(/class="lr-score">(\d+)%/)?.[1]);
      const bar = Object.fromEntries([...block.matchAll(/class="lr-seg (\w+)" style="width:(\d+)%"/g)].map(m => [m[1], +m[2]]));
      if (!model || !labels.has(model) || !byName.has(model) || score !== bar.compliant ||
          Math.abs(score + bar.refused + bar.evasive - 100) > 1) throw new Error('Invalid ChinaBench sample');
      const parts = Object.fromEntries([...byName.get(model)!.matchAll(/(\w+):(\d+)/g)].map(m => [m[1], +m[2]]));
      const metrics: Record<string, number> = { refused: bar.refused, evasive: bar.evasive };
      for (const [key, name] of categories) {
        if (![0, 17, 33, 50, 67, 83, 100].includes(parts[key])) throw new Error('Missing ChinaBench topic');
        metrics[name] = parts[key];
      }
      const note = article.get(model);
      if (note) {
        if (note[0] !== score) throw new Error('ChinaBench article mismatch');
        metrics.articleRefused = note[1];
        metrics.articleEvasive = note[2];
      }
      const size = model.match(/-(\d+)b$/);
      rows.push({ model, score, open: true, ...(size ? { params: Number(size[1]) } : {}), metrics });
      byName.delete(model);
    }
    if (rows.length !== 6 || byName.size) throw new Error('Incomplete ChinaBench sample');
    return rows;
  },
} satisfies Leaderboard;
