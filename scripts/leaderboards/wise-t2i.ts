import type { Leaderboard, LeaderboardRow, BoardStat } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchBytes, fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

// The current README points to WISE Verified. The original GPT-4o evaluation
// remains in WISE_legacy. The authors also publish runs in the ICML paper.
const feed = 'https://raw.githubusercontent.com/PKU-YuanGroup/WISE/main/WISE_legacy/README.md';
const pdf = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/niu26c/niu26c.pdf';
const paper = 'https://proceedings.mlr.press/v306/niu26c.html';
const hash = '3147bb4e1775ee7e49a7fd28d43f74999835f1256ce9d58d15db68f01046ae4d';
const domains = ['culture', 'time', 'space', 'biology', 'physics', 'chemistry'];
const keys = [...domains, 'overall'];
const display = (s: string) => s[0].toUpperCase() + s.slice(1);

// Table 1 gives the six domains in the same order as the README, then Overall.
// Track the shared rows to ensure paper controls still describe the same runs.
const published: Record<string, number[]> = {
  "FLUX.1-dev": [0.48, 0.58, 0.62, 0.42, 0.51, 0.35, 0.5],
  "FLUX.1-schnell": [0.39, 0.44, 0.5, 0.31, 0.44, 0.26, 0.4],
  "PixArt-Alpha": [0.45, 0.5, 0.48, 0.49, 0.56, 0.34, 0.47],
  "playground-v2.5": [0.49, 0.58, 0.55, 0.43, 0.48, 0.33, 0.49],
  "SD-v1-5": [0.34, 0.35, 0.32, 0.28, 0.29, 0.21, 0.32],
  "SD-2-1": [0.3, 0.38, 0.35, 0.33, 0.34, 0.21, 0.32],
  "SD-XL-base-0.9": [0.43, 0.48, 0.47, 0.44, 0.45, 0.27, 0.43],
  "SD-3-medium": [0.42, 0.44, 0.48, 0.39, 0.47, 0.29, 0.42],
  "SD-3.5-medium": [0.43, 0.5, 0.52, 0.41, 0.53, 0.33, 0.45],
  "SD-3.5-large": [0.44, 0.5, 0.58, 0.44, 0.52, 0.31, 0.46],
  "BAGEL": [0.44, 0.55, 0.68, 0.44, 0.6, 0.39, 0.52],
  "BAGEL+CoT": [0.76, 0.69, 0.75, 0.65, 0.75, 0.58, 0.7],
  "Qwen-Image": [0.62, 0.63, 0.77, 0.57, 0.75, 0.4, 0.62],
  "UniWorld-V1": [0.53, 0.55, 0.73, 0.45, 0.59, 0.41, 0.55],
  "MetaQuery-XL": [0.56, 0.55, 0.62, 0.49, 0.63, 0.41, 0.55],
  "BLIP3o-8B": [0.49, 0.51, 0.63, 0.54, 0.63, 0.37, 0.52],
  "Emu3": [0.34, 0.45, 0.48, 0.41, 0.45, 0.27, 0.39],
  "Janus-Pro-7B": [0.3, 0.37, 0.49, 0.36, 0.42, 0.26, 0.35],
  "Janus-Pro-1B": [0.2, 0.28, 0.45, 0.24, 0.32, 0.16, 0.26],
  "Janus-1.3B": [0.16, 0.26, 0.35, 0.28, 0.3, 0.14, 0.23],
  "vila-u-7b-256": [0.26, 0.33, 0.37, 0.35, 0.39, 0.23, 0.31],
};
// Table 2 reports scores and changes for simpler prompts rewritten by GPT-4o.
// These controls never enter the leaderboard as standalone results.
const rewritten: Record<string, number[]> = {
  "FLUX.1-dev": [0.75, 0.27, 0.7, 0.12, 0.76, 0.14, 0.69, 0.27, 0.71, 0.2, 0.68, 0.33, 0.73, 0.23],
  "FLUX.1-schnell": [0.63, 0.24, 0.58, 0.14, 0.67, 0.17, 0.58, 0.27, 0.58, 0.14, 0.44, 0.18, 0.6, 0.2],
  "PixArt-Alpha": [0.66, 0.21, 0.64, 0.14, 0.55, 0.07, 0.58, 0.09, 0.64, 0.08, 0.62, 0.28, 0.63, 0.16],
  "playground-v2.5": [0.78, 0.29, 0.72, 0.14, 0.63, 0.08, 0.69, 0.26, 0.67, 0.19, 0.6, 0.27, 0.71, 0.22],
  "SD-v1-5": [0.59, 0.25, 0.5, 0.15, 0.41, 0.09, 0.47, 0.19, 0.44, 0.15, 0.36, 0.15, 0.5, 0.18],
  "SD-2-1": [0.63, 0.33, 0.61, 0.23, 0.44, 0.09, 0.5, 0.17, 0.49, 0.15, 0.41, 0.2, 0.55, 0.23],
  "SD-XL-base-0.9": [0.68, 0.25, 0.71, 0.23, 0.59, 0.12, 0.61, 0.17, 0.67, 0.22, 0.55, 0.28, 0.65, 0.22],
  "SD-3-medium": [0.76, 0.34, 0.65, 0.21, 0.68, 0.2, 0.59, 0.2, 0.67, 0.2, 0.59, 0.3, 0.69, 0.27],
  "SD-3.5-medium": [0.73, 0.3, 0.69, 0.19, 0.67, 0.15, 0.68, 0.27, 0.67, 0.14, 0.6, 0.27, 0.69, 0.24],
  "SD-3.5-large": [0.78, 0.34, 0.69, 0.19, 0.68, 0.1, 0.64, 0.2, 0.7, 0.18, 0.64, 0.33, 0.72, 0.26],
  "BAGEL": [0.68, 0.24, 0.75, 0.2, 0.75, 0.07, 0.71, 0.27, 0.81, 0.21, 0.81, 0.42, 0.73, 0.21],
  "Qwen-Image": [0.91, 0.29, 0.82, 0.19, 0.92, 0.15, 0.88, 0.31, 0.91, 0.16, 0.8, 0.4, 0.88, 0.26],
  "UniWorld-V1": [0.81, 0.28, 0.75, 0.2, 0.84, 0.11, 0.71, 0.26, 0.76, 0.17, 0.69, 0.28, 0.78, 0.23],
  "MetaQuery-XL": [0.81, 0.25, 0.73, 0.18, 0.69, 0.07, 0.67, 0.18, 0.59, -0.04, 0.58, 0.17, 0.72, 0.17],
  "BLIP3o-8B": [0.8, 0.31, 0.7, 0.19, 0.75, 0.12, 0.8, 0.26, 0.76, 0.13, 0.73, 0.36, 0.76, 0.24],
  "Emu3": [0.7, 0.36, 0.62, 0.17, 0.6, 0.12, 0.59, 0.18, 0.56, 0.11, 0.52, 0.25, 0.63, 0.24],
  "Janus-Pro-7B": [0.75, 0.45, 0.66, 0.29, 0.7, 0.21, 0.71, 0.35, 0.73, 0.31, 0.59, 0.33, 0.71, 0.36],
  "Janus-Pro-1B": [0.6, 0.4, 0.59, 0.31, 0.59, 0.14, 0.66, 0.42, 0.63, 0.31, 0.58, 0.42, 0.6, 0.34],
  "Janus-1.3B": [0.4, 0.24, 0.48, 0.22, 0.49, 0.14, 0.54, 0.26, 0.53, 0.23, 0.44, 0.3, 0.46, 0.23],
  "vila-u-7b-256": [0.54, 0.28, 0.51, 0.18, 0.49, 0.12, 0.57, 0.22, 0.56, 0.17, 0.58, 0.35, 0.54, 0.23],
};
// Tables 5 and 6 each give three pairs of rank and score. Their tie rules
// differ, so keep the table-specific ranks even where a score is shared.
const weights: Record<string, number[]> = {
  "Qwen-Image": [1, 0.5, 1, 0.52, 1, 0.53],
  "UniWorld-V1": [2, 0.44, 2, 0.46, 2, 0.46],
  "FLUX.1-dev": [3, 0.43, 3, 0.45, 2, 0.46],
  "SD-3.5-large": [4, 0.4, 4, 0.41, 4, 0.42],
  "SD-3.5-medium": [5, 0.37, 5, 0.39, 5, 0.4],
  "SD-3-medium": [6, 0.36, 7, 0.37, 7, 0.37],
  "SD-XL-base-0.9": [7, 0.36, 6, 0.38, 6, 0.38],
  "FLUX.1-schnell": [8, 0.34, 8, 0.35, 8, 0.36],
  "Janus-Pro-7B": [9, 0.3, 9, 0.31, 9, 0.31],
  "SD-v1-5": [10, 0.28, 10, 0.28, 10, 0.27],
  "SD-2-1": [11, 0.27, 11, 0.28, 11, 0.27],
  "Janus-Pro-1B": [12, 0.23, 12, 0.23, 12, 0.22],
  "Janus-1.3B": [13, 0.2, 13, 0.19, 13, 0.18],
};
const judges: Record<string, number[]> = {
  "Qwen-Image": [1, 0.62, 1, 0.5, 1, 0.57],
  "UniWorld-V1": [2, 0.55, 2, 0.44, 2, 0.45],
  "FLUX.1-dev": [3, 0.5, 3, 0.43, 2, 0.45],
  "SD-3.5-large": [4, 0.46, 4, 0.4, 4, 0.44],
  "SD-3.5-medium": [5, 0.45, 5, 0.37, 5, 0.42],
  "SD-XL-base-0.9": [6, 0.43, 6, 0.36, 6, 0.4],
  "SD-3-medium": [7, 0.42, 6, 0.36, 6, 0.4],
  "FLUX.1-schnell": [8, 0.4, 8, 0.34, 9, 0.37],
  "Janus-Pro-7B": [9, 0.35, 9, 0.3, 8, 0.38],
  "SD-v1-5": [10, 0.32, 10, 0.28, 10, 0.34],
  "SD-2-1": [10, 0.32, 11, 0.27, 10, 0.34],
  "Janus-Pro-1B": [12, 0.26, 12, 0.23, 13, 0.28],
  "Janus-1.3B": [13, 0.23, 13, 0.2, 12, 0.29],
};
// Table 9 evaluates a separate five-seed run with Gemini.
const seeds: Record<string, number> = {
  "Qwen-Image": 0.5029,
  "FLUX.1-dev": 0.4225,
  "SD-3.5-large": 0.404,
  "SD-3.5-medium": 0.3714,
  "SD-3-medium": 0.3584,
  "SD-XL-base-0.9": 0.3584,
  "FLUX.1-schnell": 0.3388,
  "Janus-Pro-7B": 0.3043,
  "SD-v1-5": 0.2758,
  "Janus-Pro-1B": 0.2339,
  "Janus-1.3B": 0.208,
};
// Additional models from Table 11. NextFlow lacks a variant designation in
// the paper and could duplicate the identically scoring NextFlow-RL entry.
const additional: Record<string, number> = {
  "LongCat-Next": 0.57,
  "Infinity": 0.47,
  "Emu3.5": 0.57,
  "LongCat-Image": 0.65,
  "Hunyuan-Image 3.0": 0.57,
  "DeepGen1.0": 0.73,
};

const stats: Record<string, BoardStat> = {};
const measure = (name: string, note: string): BoardStat => ({ name, note, unit: 'score', better: 'higher' });
for (const k of keys) {
  stats['rewrite_' + k] = measure('Rewritten prompts, ' + k, 'Table 2. GPT-4o simplified the prompts before generation.');
  stats['gain_' + k] = measure('Gain on rewritten prompts, ' + k, 'Table 2. Change from the original prompt score.');
}
const gemini = 'Gemini 3.1 Flash Lite Preview';
const rank = (name: string, note: string): BoardStat => ({ name, note, unit: 'count', better: 'lower' });
const weightNames = ['0.7/0.2/0.1', '0.5/0.3/0.2', '0.4/0.4/0.2'];
const judgeNames = ['GPT-4o', gemini, 'Qwen3.5-122B-A10B'];
weightNames.forEach((name, i) => {
  const note = 'Table 5. ' + gemini + ' judges consistency, realism and aesthetics with these weights.';
  stats['weight' + i] = measure('Gemini, weights ' + name, note);
  stats['weightRank' + i] = rank('Rank with weights ' + name, note);
});
judgeNames.forEach((name, i) => {
  stats['judgeRank' + i] = rank(name + ' judge rank', 'Table 6. Ranking among the 13 models tested with all three judges.');
});
stats.qwenJudge = measure('Qwen3.5-122B-A10B judge score', 'Table 6. Same prompts with a different judge.');
stats.fiveSeeds = measure('Gemini, five-seed mean', 'Table 9. ' + gemini + ' judged images generated with seeds 42 through 46.');

export function parseOriginal(source: string): LeaderboardRow[] {
  const blocks = tables(source);
  if (blocks.length !== 1 || !source.includes('Overall WiScore') || !source.includes('gpt-4o-2024-05-13'))
    throw Error('Missing original WISE results');
  const groups = ['Dedicated T2I', 'Unify MLLM'];
  const header = ['Model', 'Cultural', 'Time', 'Space', 'Biology', 'Physics', 'Chemistry', 'Overall'];
  const raw = new Map<string, number[]>();
  let group = 0, headings = 0;
  for (const row of blocks[0]) {
    const cells = row.map(x => x.text);
    if (cells.length === 1 && cells[0] === groups[group]) { group++; continue; }
    if (JSON.stringify(cells) === JSON.stringify(header)) { headings++; continue; }
    if (group !== headings || group === 0 || cells.length !== 8 || !cells[0] || raw.has(cells[0]) ||
        cells.slice(1).some(c => !/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(c))) throw Error('Invalid original WISE row');
    raw.set(cells[0], cells.slice(1).map(Number));
  }
  if (raw.size < 37 || group !== 2 || headings !== 2) throw Error('Incomplete original WISE leaderboard');
  const pageNames = new Set(raw.keys());
  for (const [name, values] of Object.entries(published)) {
    if (!raw.has(name) && (name === 'BAGEL+CoT' || name === 'BLIP3o-8B')) raw.set(name, values);
    if (JSON.stringify(raw.get(name)) !== JSON.stringify(values)) throw Error('WISE Table 1 no longer matches ' + name);
  }
  for (const [name, score] of Object.entries(additional)) {
    if (!raw.has(name)) raw.set(name, [score]);
    if (raw.get(name)?.at(-1) !== score) throw Error('WISE Table 11 no longer matches ' + name);
  }
  return [...raw].map(([name, values]) => {
    const metrics: Record<string, number> = {};
    if (values.length === 7) domains.forEach((k, i) => { metrics[k] = values[i]; });
    if (Object.hasOwn(rewritten, name)) keys.forEach((k, i) => {
      metrics['rewrite_' + k] = rewritten[name][2 * i];
      metrics['gain_' + k] = rewritten[name][2 * i + 1];
    });
    if (Object.hasOwn(weights, name)) {
      weightNames.forEach((_, i) => {
        metrics['weightRank' + i] = weights[name][2 * i];
        metrics['weight' + i] = weights[name][2 * i + 1];
        metrics['judgeRank' + i] = judges[name][2 * i];
      });
      metrics.qwenJudge = judges[name][5];
    }
    if (Object.hasOwn(seeds, name)) metrics.fiveSeeds = seeds[name];
    return {
      model: name === 'GPT4o' ? 'GPT4o (snapshot unspecified)' : name.replace(/\+CoT$/, ''),
      setting: name.endsWith('+CoT') ? 'Original, CoT' : 'Original',
      score: values.at(-1)!, metrics: Object.keys(metrics).length ? metrics : undefined,
      link: pageNames.has(name) ? undefined : paper,
    };
  });
}
const board: Leaderboard = {
  benchmark: 'wise-t2i',
  url: 'https://github.com/PKU-YuanGroup/WISE/tree/main/WISE_legacy', feed,
  terms: 'The WISE authors publish their original leaderboard and additional results in the ICML 2026 proceedings.',
  headline: 'The original WiScore weights six domains. The authors use GPT-4o to judge images. The leaderboard includes additional models from Tables 1 and 11 of the paper.',
  aliases: { 'SD-v1-5': 'sd-1-5', 'SD-3.5-large': 'stable-diffusion-3-5-large' },
  parts: Object.fromEntries(domains.map(k => [k, { name: display(k), group: 'Domain' }])),
  stats,
  async fetch() {
    const html = await fetchText(feed, {}, 1);
    await new Promise(resolve => setTimeout(resolve, 1100));
    const bytes = await fetchBytes(pdf, {}, 1);
    if (createHash('sha256').update(Buffer.from(bytes)).digest('hex') !== hash)
      throw Error('WISE paper changed. Recheck Tables 1, 2, 5, 6, 9 and 11.');
    return parseOriginal(html);
  },
};
export default board;
