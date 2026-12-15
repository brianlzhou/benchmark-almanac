import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const project = 'https://lamda-nesy.github.io/TriViewBench/';
const url = project + 'leaderboard.html';
const feed = project + 'scores.js';
const levels = [3031, 3447, 3465, 4231]; // Question counts from Table 7 of arXiv 2606.26029.
const categories = [
  ['localDecision', 'Local decision'],
  ['objectCounting', 'Object counting'],
  ['globalRecovery', 'Global recovery'],
];

// Table 2 supplies the four levels and overall. Each subsequent group has four
// levels and the authors' average for one category (Table 5, direct prompting).
// Only attach this detail if all five published values still agree.
const original = new Map<string, number[]>([
  ['GPT-4o', [86.41, 68.7, 50.74, 42.76, 60.35, 81.73, 77.06, 72.25, 71.3, 74.52, 87.2, 66.74, 45.3, 35.21, 58.52, 88.2, 68.1, 26.03, 9.05, 47.48]],
  ['Claude-3.7-Sonnet', [84.16, 72.41, 67.99, 54.9, 68.62, 86.25, 81.8, 80.38, 78.43, 80.99, 83.05, 72.4, 67.36, 50.45, 68.23, 86.4, 64.71, 43.8, 31.19, 56.42]],
  ['Gemini-2.5-Flash', [91.52, 83.35, 81.9, 65.94, 79.55, 94.54, 89.2, 90.24, 87.09, 89.65, 90.6, 82.86, 79.8, 61.52, 78.59, 92.0, 83.94, 72.31, 54.53, 75.51]],
  ['LLaVA-OneVision-Qwen2-0.5B', [18.15, 21.64, 14.69, 15.91, 17.48, 45.01, 41.63, 46.99, 40.61, 43.42, 14.0, 19.0, 0.93, 7.04, 10.06, 6.2, 0.9, 0.0, 0.0, 1.82]],
  ['LLaVA-OneVision-Qwen2-7B', [45.6, 28.17, 18.07, 18.34, 26.49, 56.12, 52.67, 43.35, 42.6, 47.23, 47.2, 20.76, 8.94, 8.6, 21.52, 28.0, 6.79, 0.0, 2.21, 9.41]],
  ['Qwen2.5-VL-3B-Instruct', [47.21, 28.4, 14.34, 20.37, 26.59, 60.08, 52.79, 38.95, 46.57, 47.81, 47.95, 19.46, 4.65, 9.41, 20.54, 30.6, 8.37, 0.0, 1.61, 10.3]],
  ['Qwen2.5-VL-7B-Instruct', [64.14, 42.36, 22.74, 25.05, 37.05, 62.71, 66.26, 44.4, 50.09, 54.1, 70.0, 39.03, 16.74, 14.24, 35.06, 42.2, 1.13, 0.0, 0.8, 11.44]],
  ['Qwen2.5-VL-32B-Instruct', [67.21, 49.38, 35.3, 32.1, 44.59, 78.15, 65.9, 54.07, 55.14, 60.83, 68.55, 47.74, 32.7, 26.21, 43.8, 50.2, 19.23, 5.17, 1.61, 19.19]],
  ['Qwen3-VL-2B-Instruct', [60.34, 48.1, 38.61, 33.59, 44.07, 72.88, 75.73, 70.81, 68.32, 71.49, 65.6, 44.29, 30.89, 24.75, 41.41, 26.0, 11.99, 0.0, 1.81, 9.98]],
  ['Qwen3-VL-4B-Instruct', [69.55, 58.8, 43.61, 40.75, 52.0, 72.13, 75.97, 69.19, 67.42, 70.67, 68.65, 54.64, 34.81, 31.09, 47.2, 70.4, 47.29, 23.55, 14.49, 38.85]],
  ['Qwen3-VL-8B-Instruct', [79.54, 64.93, 55.58, 46.68, 60.32, 86.82, 87.26, 83.83, 81.95, 84.49, 77.6, 60.69, 48.81, 38.98, 56.49, 79.6, 44.8, 21.69, 11.47, 39.42]],
  ['Qwen3-VL-32B-Instruct', [86.04, 69.39, 54.26, 43.02, 61.38, 93.03, 87.01, 87.37, 83.21, 86.83, 85.65, 66.23, 46.8, 29.68, 56.94, 80.2, 56.33, 12.6, 14.69, 40.77]],
  ['InternVL3.5-1B', [47.18, 34.32, 24.94, 25.9, 32.26, 58.57, 57.28, 51.2, 52.89, 54.28, 50.1, 31.84, 16.94, 18.41, 29.37, 23.4, 4.07, 0.21, 0.2, 7.12]],
  ['InternVL3.5-2B', [56.78, 38.53, 29.55, 26.87, 36.76, 53.3, 54.61, 57.22, 50.45, 53.88, 60.6, 34.33, 22.0, 18.71, 34.02, 45.2, 17.87, 0.0, 0.0, 15.86]],
  ['InternVL3.5-4B', [49.39, 45.66, 40.35, 34.11, 41.71, 80.04, 79.49, 76.75, 77.71, 78.19, 48.4, 37.22, 27.58, 16.6, 32.37, 20.8, 15.38, 12.81, 6.24, 13.78]],
  ['InternVL3.5-8B', [40.84, 40.91, 37.52, 28.43, 36.34, 76.46, 74.88, 73.21, 69.77, 73.0, 37.85, 30.77, 24.95, 12.93, 26.53, 15.0, 21.72, 10.74, 12.47, 14.82]],
  ['InternVL3.5-14B', [51.86, 46.68, 39.54, 32.45, 41.79, 80.41, 77.67, 72.25, 69.95, 74.03, 51.3, 40.72, 30.06, 21.38, 35.79, 23.8, 16.06, 6.82, 5.84, 13.1]],
  ['InternVL3.5-38B', [56.55, 46.19, 39.28, 34.98, 43.37, 85.88, 77.06, 73.88, 70.22, 75.29, 45.35, 37.5, 29.34, 23.99, 34.0, 70.2, 22.4, 4.34, 7.24, 26.37]],
]);

function parse(html: string, layout: string, source: string): LeaderboardRow[] {
  if (!html.includes('Leaderboard · TriViewBench') || !html.includes('Exact-match accuracy (%) across 14,174 questions') ||
      !html.includes('Overall accuracy pools questions across levels.') ||
      !html.includes('<script src="scores.js"></script>') || !html.includes('<script src="board.js"></script>') ||
      !layout.includes("const columns=['Model','Level 1','Level 2','Level 3','Level 4','Overall']") ||
      !layout.includes("const human=scores.find(r=>r[0]==='Human')") ||
      !layout.includes("const type=r=>/^(GPT-|Claude-|Gemini-|Kimi-)/.test(r[0])?'Proprietary':'Open-source'")) {
    throw new Error('TriViewBench: changed evaluation protocol');
  }
  // Parse the literal array as JSON. Never run the site's JavaScript.
  const literal = /^\s*const scores\s*=\s*(\[[\s\S]*\])\s*;?\s*$/.exec(source);
  if (!literal) throw new Error('TriViewBench: incomplete board');
  const data: unknown = JSON.parse(literal[1]);
  const count = layout.match(/of (\d+) models · Table 2 · Higher is better/);
  if (!Array.isArray(data) || !count || data.length !== Number(count[1]) + 1) throw new Error('TriViewBench: incomplete board');
  const missing = new Set([...original.keys(), 'Claude-Opus-4.8', 'Kimi-k2.5', 'Human']);
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const raw of data) {
    if (!Array.isArray(raw) || raw.length !== 6) throw new Error('TriViewBench: invalid row');
    const [name, ...scores] = raw;
    if (typeof name !== 'string' || name !== name.trim() || !/^[a-zA-Z0-9][\w .+:/-]*$/.test(name) ||
        scores.some(s => typeof s !== 'string' || !/^(?:0|[1-9]\d?|100)\.\d\d$/.test(s) || Number(s) > 100)) {
      throw new Error('TriViewBench: invalid model or accuracy');
    }
    const model = guardSnapshot(name);
    const id = model.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!id || seen.has(id)) throw new Error('TriViewBench: duplicate model');
    seen.add(id);
    missing.delete(name);
    const values = scores.map(Number);
    if (name === 'Human') {
      if (values.join('|') !== '99.67|99|99.67|98.67|99.25') throw new Error('TriViewBench: changed human reference');
      continue;
    }
    if (isRefRow(name) || /^human\b/i.test(name)) throw new Error('TriViewBench: unexpected reference');
    // Both the four level accuracies and the overall score have two decimal places.
    const pooled = levels.reduce((sum, n, i) => sum + n * values[i], 0) / 14174;
    if (Math.abs(pooled - values[4]) > 0.01000001) throw new Error('TriViewBench: inconsistent pooled accuracy');
    const details = original.get(name);
    const metrics: Record<string, number> = {};
    levels.forEach((_, i) => { metrics['level' + (i + 1)] = values[i]; });
    if (details) {
      if (values.some((v, i) => v !== details[i])) throw new Error('TriViewBench: check the paper against ' + name);
      categories.forEach(([key], c) => {
        levels.forEach((_, i) => { metrics[key + (i + 1)] = details[5 + 5 * c + i]; });
        metrics[key] = details[9 + 5 * c];
      });
    }
    // The site classifies Kimi by prefix with proprietary models, although the
    // catalog records open weights. Omit that flag rather than override the catalog.
    const open = details ? !/^(GPT-|Claude-|Gemini-)/.test(name) : name === 'Claude-Opus-4.8' ? false : undefined;
    rows.push({ model, score: values[4], metrics, ...(open !== undefined ? { open } : {}) });
  }
  if (missing.size) throw new Error('TriViewBench: incomplete board');
  return rows;
}

export default {
  benchmark: 'triviewbench',
  url,
  feed,
  terms: 'The authors publish scores on their leaderboard and category results in Table 5 of arXiv 2606.26029 (CC BY 4.0).',
  headline: 'Overall exact-match accuracy pools 14,174 questions across four levels. The paper gives direct-prompting categories for its original 18 models.',
  parts: {
    ...Object.fromEntries(levels.map((_, i) => ['level' + (i + 1), { name: 'Level ' + (i + 1), group: 'Complexity level' }])),
    ...Object.fromEntries(categories.flatMap(([key, label]) => levels.map((_, i) =>
      [key + (i + 1), { name: label + ', level ' + (i + 1), group: label }]))),
  },
  stats: {
    localDecision: { name: 'Local decision', unit: '%', better: 'higher' },
    objectCounting: { name: 'Object counting', unit: '%', better: 'higher' },
    globalRecovery: { name: 'Global recovery', unit: '%', better: 'higher' },
  },
  async fetch() {
    const page = await fetchText(url, { redirect: 'error' }, 1);
    const layout = await fetchText(project + 'board.js', { redirect: 'error' }, 1);
    const scores = await fetchText(feed, { redirect: 'error' }, 1);
    return parse(page, layout, scores);
  },
} satisfies Leaderboard;
