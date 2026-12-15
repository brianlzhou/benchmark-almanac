// The project board now includes GPT-image-1, absent from Table 4.
// GGBench-Code values are from Table 5 of arXiv:2511.11134. Archived HTML SHA-256
// 7db0552839359ca6f5ecd971ddcf3dd1224488c404bb6a87d05c6e169972a1d1.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/np-ax7-tables.ts';

const FEED = 'https://openraiser.github.io/GGBench/';
const keys = ['vlmT', 'vlmIMid', 'vlmIRes', 'lpips', 'psnr', 'ssim', 'score', 'human'];
const supplement = ['codePassAt1', 'codeBleu', 'codeRuby', 'codeRougeL', 'codeChrF', 'codeEditDist'];
// Table 4 visual score for joining, followed by the six Table 5 columns.
const paper = new Map<string, number[]>([
  ['GPT-4o', [14.43, 7.87, 8.33, 12.85, 27.41, 29.17, 78.92]],
  ['GLM-4.5V', [15.33, 14.25, 10.28, 17.53, 30.48, 38.32, 79.61]],
  ['Qwen3-14B', [26.13, 34.30, 14.04, 23.85, 38.07, 44.36, 76.89]],
  ['Gemini 2.5 Pro', [26.61, 32.67, 24.21, 40.56, 50.50, 65.87, 71.14]],
  ['DeepSeek-R1', [41.45, 54.36, 18.46, 33.68, 42.69, 60.11, 73.64]],
  ['GPT-4', [33.04, 50.53, 17.31, 28.54, 44.62, 51.25, 70.34]],
  ['Qwen3-VL', [36.74, 69.31, 23.24, 38.61, 50.73, 63.51, 70.24]],
  ['DeepSeek-V3.1', [49.77, 70.09, 20.44, 35.14, 47.36, 59.24, 70.87]],
  ['Claude Sonnet 4.5', [54.11, 75.34, 22.04, 36.77, 49.68, 60.28, 70.81]],
  ['GPT-5', [57.08, 79.02, 18.87, 39.92, 44.08, 62.44, 74.13]],
]);
function normalizeModel(label: string): string {
  if (label === 'Nano Banana') return 'Gemini 2.5 Flash Image (Nano Banana)';
  if (label === 'Qwen3-VL') return guardSnapshot('Qwen3-VL-235B-A22B');
  return guardSnapshot(label);
}
export default {
  benchmark: 'ggbench-geometric',
  url: FEED + '#leaderboard',
  feed: FEED,
  terms: 'The GGBench authors publish the project leaderboard. Tables 4 and 5 of arXiv:2511.11134 supply the paper comparisons.',
  headline: 'VLM-I measures overall geometric construction quality. The project website and Table 4 report different middle and final scores for GPT-4. Both give the same overall score. Table 5 reports the code evaluation separately.',
  stats: {
    human: { name: 'Human Overall Score', unit: '%', better: 'higher' },
    vlmT: { name: 'Planning (VLM-T)', unit: '%', better: 'higher' },
    vlmIMid: { name: 'Middle Process (VLM-I-Mid)', unit: '%', better: 'higher' },
    vlmIRes: { name: 'Final Result (VLM-I-Res)', unit: '%', better: 'higher' },
    lpips: { name: 'LPIPS (×10⁻²)', unit: 'score', better: 'lower' },
    psnr: { name: 'PSNR', unit: 'score', better: 'higher' },
    ssim: { name: 'SSIM', unit: '%', better: 'higher' },
    codePassAt1: { name: 'GGBench-Code Pass@1', unit: '%', better: 'higher' },
    codeBleu: { name: 'GGBench-Code mean BLEU', unit: 'score', better: 'higher' },
    codeRuby: { name: 'GGBench-Code mean RUBY', unit: 'score', better: 'higher' },
    codeRougeL: { name: 'GGBench-Code mean ROUGE-L', unit: 'score', better: 'higher' },
    codeChrF: { name: 'GGBench-Code mean chrF', unit: 'score', better: 'higher' },
    codeEditDist: { name: 'GGBench-Code mean edit distance', unit: 'score', better: 'lower' },
    websiteMid: { name: 'Middle process on the project website', unit: '%', better: 'higher' },
    websiteRes: { name: 'Final result on the project website', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const table = tables(await fetchText(FEED)).find(t => t[0]?.map(c => c.text).join('|') ===
      'Model|Planning|Middle Process|Final Result|Overall Scores');
    if (!table || table.length < 20 || table[1].map(c => c.text).join('|') !==
      'VLM-T &uarr;|VLM-I-Mid &uarr;|VLM-I-Res &uarr;|LPIPS &times;10 -2 &darr;|PSNR &uarr;|SSIM &times;10 -2 &uarr;|VLM-I &uarr;|Human &uarr;') {
      throw new Error('GGBench layout changed');
    }
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    let group = 0;
    for (const cells of table.slice(2)) {
      const [label, ...body] = cells.map(c => c.text);
      if (!body.length && label === ['End-to-end UMMs', 'LLMs/LRMs'][group]) { group++; continue; }
      const model = normalizeModel(label);
      if (!group || !model || seen.has(model) || body.length !== keys.length) throw new Error('Invalid GGBench row');
      seen.add(model);
      const metrics: Record<string, number> = {};
      for (const [i, value] of body.entries()) {
        if (group === 1 && i < 2 && value === '&mdash;') {
          if (['Janus', 'BAGEL', 'Nano Banana'].includes(label) || body[1 - i] !== '&mdash;') {
            throw new Error('GGBench incomplete stages');
          }
          continue;
        }
        if (!/^\d+(?:\.\d+)?$/.test(value) || Number(value) > 100) throw new Error('Invalid GGBench score');
        metrics[keys[i]] = Number(value);
      }
      const score = metrics.score;
      delete metrics.score;
      const add = paper.get(label);
      if (add) {
        if (group !== 2 || score !== add[0]) throw new Error('Review GGBench-Code join');
        supplement.forEach((k, i) => { metrics[k] = add[i + 1]; });
      }
      if (label === 'GPT-4') {
        if (metrics.vlmIMid !== 50.39 || metrics.vlmIRes !== 20.30) throw new Error('Review GPT-4 discrepancy');
        metrics.websiteMid = metrics.vlmIMid;
        metrics.websiteRes = metrics.vlmIRes;
        metrics.vlmIMid = 50.99; // Table 4.
        metrics.vlmIRes = 15.10;
      }
      rows.push({ model, score, metrics });
    }
    if (![...paper.keys(), 'Qwen-Image', 'Seedream 4.0', 'Janus', 'BAGEL', 'Nano Banana', 'GPT-image-1']
      .every(label => seen.has(normalizeModel(label)))) throw new Error('Missing GGBench entry');
    return rows;
  },
} satisfies Leaderboard;
