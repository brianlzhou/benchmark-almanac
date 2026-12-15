import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables, text } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2406.09418';
const headings = ['Method', 'CI', 'DO', 'CU', 'TU', 'CO', 'Avg.', 'Caption', 'Spatial', 'Reasoning'];
const names = ['Video-ChatGPT', 'BT-Adapter', 'VTimeLLM', 'Chat-UniVi', 'VideoChat2', 'VideoGPT+'];

// Table 1 is the original benchmark. Table 3 reports MVBench percentages.
export function parseVCGDiverse(html: string): LeaderboardRow[] {
  const figures = [...html.matchAll(/<figure\b[^>]*\bid="S6\.T2"[^>]*>([\s\S]*?)<\/figure>/g)];
  if (figures.length !== 1) throw new Error('Missing or duplicate VCGBench-Diverse table');
  const figure = figures[0][1];
  const caption = text(figure.match(/<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/)?.[1] ?? '');
  if (!caption.startsWith('Table 2: Performance of VideoGPT+ on VCGBench-Diverse.') ||
      !caption.includes('All models use 16 frames except Video-ChatGPT and Chat-UniVi, which use 100 and 64 frames, respectively.'))
    throw new Error('VCGBench-Diverse evaluation changed');
  const found = tables(figure);
  if (found.length !== 1 || found[0].length !== names.length + 1 ||
      found[0][0].map(c => c.text).join('|') !== headings.join('|'))
    throw new Error('VCGBench-Diverse table changed');
  return found[0].slice(1).map((cells, i) => {
    const model = cells[0]?.text.replace(/\s*\((?:ACL 2024|CVPR 2024|ours)\)(?:\s*\[\s*\d+\s*\])?$/, '');
    if (model !== names[i] || cells.length !== headings.length ||
        cells.some(cell => cell.attrs.rowspan || cell.attrs.colspan))
      throw new Error('Unexpected VCGBench-Diverse model or column count');
    const values = cells.slice(1).map(({ text: raw }) => {
      if (!/^(?:[0-4]\.\d\d|5\.00)$/.test(raw)) throw new Error('Invalid VCGBench-Diverse rating');
      return Number(raw);
    });
    const [correctness, detail, context, temporal, consistency, score, captioning, spatial, reasoning] = values;
    const check = values.slice(0, 5).reduce((sum, x) => sum + x, 0) / 5;
    if (Math.abs(check - score) > .010001) throw new Error('VCGBench-Diverse average mismatch');
    const frames = model === 'Video-ChatGPT' ? 100 : model === 'Chat-UniVi' ? 64 : 16;
    return { model, score, metrics: { correctness, detail, context, temporal, consistency, captioning, spatial, reasoning, frames } };
  });
}

const board: Leaderboard = {
  benchmark: 'vcg-diverse',
  url: feed + '#S6.T2',
  static: 'paper',
  feed,
  terms: PAPER_TERMS,
  headline: 'Table 2 reports the average of five ratings. The authors also give separate scores for captioning, spatial understanding and reasoning.',
  parts: {
    correctness: { name: 'Correctness of information', group: 'Rating' },
    detail: { name: 'Detail orientation', group: 'Rating' },
    context: { name: 'Contextual understanding', group: 'Rating' },
    temporal: { name: 'Temporal understanding', group: 'Rating' },
    consistency: { name: 'Consistency', group: 'Rating' },
    captioning: { name: 'Dense captioning', group: 'Task' },
    spatial: { name: 'Spatial understanding', group: 'Task' },
    reasoning: { name: 'Visual reasoning', group: 'Task' },
  },
  stats: { frames: { name: 'Video frames', unit: 'count' } },
  async fetch() {
    return parseVCGDiverse(await paperHtml(feed));
  },
};
export default board;
