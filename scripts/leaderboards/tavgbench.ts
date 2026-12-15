import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'tavgbench',
  paper: '2404.14381',
  terms: 'Results from Table 2, Table 3 of arXiv:2404.14381. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports the authors’ AVHScore for audio and video alignment across 3,000 TAVGBench samples. Table 3 varies the two alignment components. The separate quality metrics cover the same generated samples.',
  stats: {
    fvd: { name: 'Fréchet video distance', unit: 'score', better: 'lower' },
    kvd: { name: 'Kernel video distance', unit: 'score', better: 'lower' },
    clipSim: { name: 'CLIPSIM', unit: 'score', better: 'higher' },
    fad: { name: 'Fréchet audio distance', unit: 'score', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '265ae12d64fecf15bd46',
      rows: [2, 3, 4],
      model: 0,
      score: 5,
      figureDigest: 'b804d50a25ec5bc662d1',
      names: { '2': 'AnimateDiff + AudioLDM', '3': 'AnimateDiff + Diff-Foley', '4': 'AudioLDM + TempoToken' },
      modelPools: { '2': ['AnimateDiff', 'AudioLDM'], '3': ['AnimateDiff', 'Diff-Foley'], '4': ['AudioLDM', 'TempoToken'] },
      metrics: { fvd: 1, kvd: 2, clipSim: 3, fad: 4 },
    },
    {
      anchor: 'S4.T2',
      digest: '265ae12d64fecf15bd46',
      rows: [5],
      model: 0,
      score: 5,
      figureDigest: 'b804d50a25ec5bc662d1',
      names: { '5': 'TAVDiffusion' },
      setting: 'Cross-attention and explicit alignment',
      metrics: { fvd: 1, kvd: 2, clipSim: 3, fad: 4 },
    },
    {
      anchor: 'S5.T3',
      digest: '6cfd448d0c55afd644f2',
      rows: [2, 3, 4],
      model: 0,
      score: 6,
      figureDigest: '857c27c9026c58a78160',
      names: { '2': 'TAVDiffusion', '3': 'TAVDiffusion', '4': 'TAVDiffusion' },
      settings: { '2': 'Neither component', '3': 'Explicit alignment only', '4': 'Cross-attention only' },
      metrics: { fvd: 2, kvd: 3, clipSim: 4, fad: 5 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'c681d1168f10180f3a2d69feaef44b6f2cf61fb72379d3eaaf4f26060eb66479'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 7) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
