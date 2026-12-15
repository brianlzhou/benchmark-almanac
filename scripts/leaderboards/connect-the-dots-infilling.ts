// Hossain, Salvador and Karmaker, NeurIPS 2026. The project chart reports each model's
// best QAvg across L0–L4. The poster adds Olmo-2-13B and two paired Level 2 results.
// The separate percentages rated above 4 pool settings and cannot be joined to these runs.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

const project = 'https://bridgeai-lab.github.io/Narrative-Infilling/';
const projectHash = '714e09b888758f492257b860256b3f24e52e3e76556e29017ba6931afc01265b';
const poster = 'https://neurips.cc/media/PosterPDFs/NeurIPS%202026/139404.png?t=1796254404.458873';
const posterHash = 'a5a63e96d6d4afdc430a80d14759370c20b85fce5be57d8676f8f2c42c55af36';
const best = 'Best across prompt levels L0–L4';
const level2 = 'L2 · Moderate';

const board: Leaderboard = {
  benchmark: 'connect-the-dots-infilling',
  url: project,
  feed: project,
  static: 'paper',
  terms: 'Bridge-AI Lab publishes aggregate results on its public project page and NeurIPS 2026 poster 139404.',
  headline: 'The project defines QAvg as the mean of five GPT-4.1-mini ratings (1–5) across four narrative domains.',
  aliases: {
    // The project README and cfg/config.yaml identify these instruction-tuned checkpoints.
    'Gemma-2-2B': 'gemma-2-2b-it',
    'LLaMA-3.3-70B': 'llama-3-3-70b-instruct',
    'DeepSeek-LLaMA-70B': 'deepseek-r1-distill-llama-70b',
  },
  stats: {
    atAvg: { name: 'Automatic score (AtAvg)', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(project);
    if (createHash('sha256').update(html).digest('hex') !== projectHash) {
      throw new Error('Connect the DOTs project page changed. Check the benchmark and settings again.');
    }
    const chart = html.split('Best quality score per model (QAvg)</div>')[1]?.split('Best score across prompt levels L0&ndash;L4.')[0];
    const rows: LeaderboardRow[] = [];
    for (const match of (chart ?? '').matchAll(/<div class="bar-name">([^<]+)<\/div>[^\n]*?<div class="bar-value">([1-5]\.\d{3})<\/div>/g)) {
      rows.push({ model: match[1], score: Number(match[2]), setting: best });
    }
    if (rows.length !== 9) throw new Error('Connect the DOTs best-quality chart is incomplete.');

    // The L4 paragraph identifies the model and QAvg directly.
    const fewShot = html.match(/Few-shot examples \(L4\)[^\n]*\n\s*(DeepSeek-Qwen-1\.5B) collapses to (2\.33)\./);
    if (!fewShot) throw new Error('Connect the DOTs L4 result is missing.');
    rows.push({ model: fewShot[1], score: Number(fewShot[2]), setting: 'L4 · Few-shot' });

    // Poster panels 1 and 2. Use the more precise project values for the eight shared bars.
    rows.push(...await checkedImageRows(poster, posterHash, [
      { model: 'Olmo-2-13B', score: 3.92, setting: best, link: poster },
      { model: 'Gemma-2-2B', score: 3.99, setting: level2, metrics: { atAvg: 0.337 }, link: poster },
      { model: 'DeepSeek-Qwen-32B', score: 3.76, setting: level2, metrics: { atAvg: 0.375 }, link: poster },
    ]));

    const seen = new Set<string>();
    for (const row of rows) {
      const label = row.model + '/' + row.setting;
      const size = row.model.match(/(\d+(?:\.\d+)?)B\)?$/);
      if (!size || seen.has(label) || !(row.score >= 1 && row.score <= 5)) {
        throw new Error('Invalid Connect the DOTs result for ' + label);
      }
      seen.add(label);
      // The project describes all 20 models as instruction-tuned. Keep that qualifier for
      // DeepSeek's abbreviated labels so the resolver cannot credit plain Qwen-14B.
      if (row.model.startsWith('DeepSeek-Qwen-')) row.model += ' (instruction-tuned)';
      row.open = true;
      row.params = Number(size[1]);
    }
    return rows;
  },
};
export default board;
