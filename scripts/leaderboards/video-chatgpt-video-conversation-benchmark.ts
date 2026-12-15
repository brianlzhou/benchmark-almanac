import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables, text } from '../lib/html.ts';

const original = 'https://arxiv.org/html/2306.05424';
const update = 'https://arxiv.org/html/2406.09418';
const ratings = ['correctness', 'detail', 'context', 'temporal', 'consistency'];
const labels = ['Correctness of information', 'Detail orientation', 'Contextual understanding', 'Temporal understanding', 'Consistency'];

// Locate the authors' named tables, then guard all cell values and headers. Both reports also contain unrelated QA tables.
function table(html: string, id: string, prefix: string, digest: string) {
  const figures = [...html.matchAll(/<figure\b[^>]*\bid="(S\d+\.T\d+)"[^>]*>([\s\S]*?)<\/figure>/g)].filter(m => m[1] === id);
  const figure = figures[0]?.[2] ?? '';
  const caption = text(figure.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? '');
  const matches = tables(figure);
  if (figures.length !== 1 || !caption.startsWith(prefix) || matches.length !== 1)
    throw new Error('Missing or ambiguous VCGBench table ' + id);
  const grid = matches[0].map(r => r.map(c => c.text));
  if (!createHash('sha256').update(JSON.stringify(grid)).digest('hex').startsWith(digest))
    throw new Error('Recheck VCGBench data in ' + id);
  return grid;
}

function column(grid: string[][], index: number, start = 1) {
  return grid.slice(start).map(r => Number(r[index]));
}

export function parseConversation(first: string, second: string): LeaderboardRow[] {
  const main = table(first, 'S5.T1', 'Table 1: Performance benchmarking of text generation models.', 'b9b938e98ea4742f5f7ec2a8');
  const training = table(first, 'S5.T3', 'Table 3: Human Annotated vs Semi-automatically Annotated Data', '8ed173bcdab162e335b15e19');
  const judge = table(first, 'S5.T4', 'Table 4: Evaluation using Vicuna-1.5 (13B) Model', '5c703041e2f004875e0d0b84');
  const more = table(second, 'S6.T1', 'Table 1: Performance of VideoGPT+ on VCGBench [ 1 ] . All models use 16 frames except Video-ChatGPT and Chat-UniVi which use 100 and 64 frames respectively.', '7294b8629d047dd360a70794');
  const pooling = table(second, 'S6.T5', 'Table 5: Ablation on Vision Encoder type', '26373dd6fe37066f9503a5f5');
  const backbones = table(second, 'S6.T6', 'Table 6: Ablation on LLM type.', '933e735e247018e5e50018b0');
  const order = table(second, 'S10.T7', 'Table 7: Ablation on Feature Concatenation Strategy.', '1e795f44aa2c51f833c0b049');
  const rows: LeaderboardRow[] = [];
  function add(model: string, values: number[], extra: Record<string, number> = {}) {
    if (values.length < 5 || values.length > 6 || values.some(v => !Number.isFinite(v) || v < 1 || v > 5))
      throw new Error('Invalid VCGBench rating');
    const score = values[5] ?? Number((values.reduce((a, b) => a + b, 0) / 5).toFixed(3));
    const parts = Object.fromEntries(ratings.map((key, i) => [key, values[i]]));
    rows.push({ model, score, metrics: { ...parts, ...extra } });
  }
  // Table 3 and the second paper repeat the same combined Video-ChatGPT run and give its published mean.
  const combined = column(training, 3);
  if (String(combined.slice(0, 5)) !== String(column(main, 4)) || String(combined) !== String(more[1].slice(1).map(Number)))
    throw new Error('Video-ChatGPT reference results diverge');
  for (let i = 1; i <= 4; i++) {
    const model = main[0][i], j = judge[0].indexOf(model);
    const extra: Record<string, number> = {};
    if (j > 0) ratings.forEach((key, k) => { extra[key + 'Vicuna'] = Number(judge[k + 1][j]); });
    if (i === 4) extra.frames = 100;
    add(model, i === 4 ? combined : column(main, i), extra);
  }
  add('Video-ChatGPT (human annotations only)', column(training, 1));
  add('Video-ChatGPT (automatic annotations only)', column(training, 2));
  for (const r of more.slice(2)) {
    const model = r[0].replace(/\s*(?:\[\s*\d+\s*\]|\(ours\))$/, '');
    add(model, r.slice(1).map(Number), { frames: model === 'Chat-UniVi' ? 64 : 16 });
  }
  // Six ablation columns reproduce the main VideoGPT+ run. Keep each changed model once.
  const baseline = String(more[9].slice(1).map(Number));
  const repeated = [3, 6, 8, 10].map(i => column(pooling, i, 2)).concat([backbones[2].slice(1).map(Number), order[3].slice(1).map(Number)]);
  if (repeated.some(v => String(v) !== baseline)) throw new Error('VideoGPT+ baseline changed');
  const variants: [number, string][] = [
    [1, 'image encoder only'], [2, 'video encoder only'], [4, 'CNN pooling'],
    [5, '4 × 4 image pooling'], [7, 'temporal pooling'], [9, 'without VCG+ 112K'],
  ];
  for (const [index, variant] of variants) add('VideoGPT+ (' + variant + ')', column(pooling, index, 2));
  for (const r of backbones.slice(3)) add('VideoGPT+ (' + r[0] + ')', r.slice(1).map(Number));
  add('VideoGPT+ (interleaved features)', order[2].slice(1).map(Number));
  if (rows.length !== 24 || new Set(rows.map(r => r.model)).size !== 24) throw new Error('VCGBench model count changed');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'video-chatgpt-video-conversation-benchmark',
  url: original + '#S5.T1',
  feed: original,
  terms: PAPER_TERMS,
  static: 'paper',
  headline: 'The authors report average ratings for VCGBench. For the three models without a published average, the almanac averages all five ratings. Vicuna grades appear separately.',
  parts: Object.fromEntries(ratings.map((key, i) => [key, { name: labels[i], group: 'Rating' }])),
  stats: {
    ...Object.fromEntries(ratings.map((key, i) => [key + 'Vicuna', { name: labels[i] + ' (Vicuna judge)', unit: 'score' }])),
    frames: { name: 'Video frames', unit: 'count' },
  },
  async fetch() {
    return parseConversation(await paperHtml(original), await paperHtml(update));
  },
};
export default board;
