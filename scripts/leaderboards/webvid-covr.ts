import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'webvid-covr',
  paper: '2308.14746',
  terms:
    'Results from TABLE II, TABLE III, TABLE VI, TABLE VII, TABLE VIII, TABLE IX, TABLE X, TABLE A.5, TABLE A.6, TABLE A.9, TABLE A.10 of arXiv:2308.14746. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'The paper measures recall at rank 1 on WebVid-CoVR-Test. Other columns give recall at larger ranks and the paper’s mean recall where available. Settings identify the input modalities, training data and model variants.',
  stats: {
    r5: { name: 'Recall at 5', unit: '%', better: 'higher' },
    r10: { name: 'Recall at 10', unit: '%', better: 'higher' },
    r50: { name: 'Recall at 50', unit: '%', better: 'higher' },
    meanR: { name: 'Mean recall at 1, 5, 10 and 50', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '1773278b4496e756fdc2',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      model: 3,
      score: 4,
      names: {
        '3': 'BLIP-2 (WebVid-CoVR)',
        '4': 'BLIP-2 (WebVid-CoVR)',
        '5': 'CLIP (WebVid-CoVR)',
        '6': 'BLIP (WebVid-CoVR)',
        '7': 'BLIP-2 (WebVid-CoVR)',
        '8': 'CoVR-BLIP-2',
        '9': 'CoVR-BLIP-2',
        '10': 'CoVR-CLIP',
        '11': 'CoVR-BLIP',
        '12': 'CoVR-BLIP-2',
        '13': 'CoVR-BLIP',
        '14': 'CoVR-BLIP-2',
      },
      settings: {
        '3': 'Frozen, text only',
        '4': 'Frozen, visual only',
        '5': 'Frozen, average fusion',
        '6': 'Frozen, average fusion',
        '7': 'Frozen, average fusion',
        '8': 'WebVid, text only',
        '9': 'WebVid, visual only',
        '10': 'WebVid, MLP fusion',
        '11': 'WebVid, MLP fusion',
        '12': 'WebVid, MLP fusion',
        '13': 'WebVid, cross-attention and caption loss',
        '14': 'WebVid, cross-attention and caption loss',
      },
      metrics: { r5: 5, r10: 6, r50: 7 },
    },
    {
      anchor: 'S4.T3',
      digest: '816317ae5f77935595ce',
      rows: [2, 4],
      model: 0,
      score: 2,
      names: { '2': 'CoVR-BLIP-2', '4': 'CoVR-BLIP-2' },
      settings: { '2': 'CC-CoIR only', '4': 'WebVid and CC-CoIR' },
    },
    { anchor: 'S4.T6', digest: 'b5f45ad7b06c3d6d251a', rows: [2, 4], model: 0, score: 2, setting: 'WebVid, no caption loss' },
    {
      anchor: 'S4.T7',
      digest: '76a0f92efa7a268cca04',
      rows: [5, 6, 7],
      model: 0,
      score: 3,
      names: { '5': 'CoVR-BLIP-2', '6': 'CoVR-BLIP-2', '7': 'CoVR-BLIP-2' },
      settings: { '5': 'IP2P, 1M triplets', '6': 'SynthTriplets, 1M triplets', '7': 'WV-CC-CoVIR, 1M triplets' },
    },
    {
      anchor: 'S4.T8',
      digest: '8fb2d4372501ae1bb872',
      rows: [2, 3, 4],
      model: 0,
      score: 1,
      names: { '2': 'CoVR-BLIP-2', '3': 'CoVR-BLIP-2', '4': 'CoVR-BLIP-2' },
      settings: {
        '2': 'Rule-based training text',
        '3': 'Rule-based training text paraphrased by GPT-3.5 Turbo',
        '4': 'Training text from prompted LLaMA',
      },
      metrics: { r5: 2, r10: 3, r50: 4 },
    },
    {
      anchor: 'S4.T9',
      digest: 'da5fb5f75f54eb3be5a5',
      rows: [2, 3, 4, 5, 7],
      model: 0,
      score: 3,
      names: { '2': 'CoVR-BLIP-2', '3': 'CoVR-BLIP-2', '4': 'CoVR-BLIP-2', '5': 'CoVR-BLIP-2', '7': 'CoVR-BLIP-2' },
      settings: {
        '2': 'No seed videos',
        '3': '200k videos, 11k filtered triplets',
        '4': '500k videos, 66k filtered triplets',
        '5': '1M videos, 269k filtered triplets',
        '7': '2.5M videos, 3.6M unfiltered triplets',
      },
      metrics: { meanR: 4 },
    },
    {
      anchor: 'S4.T10',
      digest: '8188955fa0a688fae9c3',
      rows: [2, 3],
      model: 0,
      score: 2,
      names: { '2': 'CoVR-BLIP-2', '3': 'CoVR-BLIP-2' },
      settings: { '2': 'Triplet batches with HN-NCE', '3': 'Video batches without HN-NCE' },
      metrics: { r5: 3, r10: 4, r50: 5 },
    },
    {
      anchor: 'S4.T5a',
      digest: '7697a171cbebb16be136',
      rows: [2],
      model: 0,
      score: 1,
      names: { '2': 'CoVR-BLIP-2' },
      settings: { '2': 'Five query frames' },
      metrics: { r5: 2, r10: 3, r50: 4 },
    },
    {
      anchor: 'S4.T6a',
      digest: '291d5d987fb54b91c68e',
      rows: [1],
      model: 0,
      score: 1,
      names: { '1': 'CoVR-BLIP-2' },
      settings: { '1': 'Base backbone without COCO fine-tuning' },
      metrics: { r5: 2, r10: 3, r50: 4 },
    },
    {
      anchor: 'S4.T9a',
      digest: '333fc4b69e847b81ffe9',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 2,
      names: { '1': 'CoVR-BLIP-2', '2': 'CoVR-BLIP-2', '3': 'CoVR-BLIP-2', '4': 'CoVR-BLIP-2' },
      settings: {
        '1': 'Static targets, 25% of training data',
        '2': 'Dynamic targets, 75% of training data',
        '3': 'Noun changes, 65% of training data',
        '4': 'Verb changes, 9% of training data',
      },
      metrics: { r5: 3, r10: 4, r50: 5 },
    },
    {
      anchor: 'S4.T10a',
      digest: '95253de05e6fc39e2223',
      rows: [3],
      model: 0,
      score: 1,
      names: { '3': 'CoVR-BLIP-2' },
      settings: { '3': 'Longest modification text, 33.35 characters on average' },
      metrics: { meanR: 2 },
    },
  ],
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  { anchor: 'S4.T9', digest: 'da5fb5f75f54eb3be5a5', at: { '11': { meanR: [6, 4] } } },
];
const board: Leaderboard = {
  ...source,
  async fetch() {
    const html = await paperHtml(source.feed);
    const rows = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    for (const { anchor, digest, at } of joins) {
      const hits = tables.filter((t) => t.anchor === anchor && t.digest === digest);
      if (hits.length !== 1) throw Error('Changed additional paper table ' + anchor);
      for (const [index, metrics] of Object.entries(at)) {
        const row = rows[Number(index)];
        if (!row) throw Error('Missing target row ' + index);
        for (const [key, [r, c, scale = 1, detail]] of Object.entries(metrics)) {
          let raw: string | undefined = hits[0].rows[r]?.[c]
            ?.trim()
            .replace(/[%*†‡]$/, '')
            .trim();
          if (detail === 'margin') raw = raw?.match(/^[(] *± *([0-9]+[.][0-9]+) *[)]$/)?.[1];
          if (raw && /^[0-9]{1,3}(?: *, *[0-9]{3})+$/.test(raw)) raw = raw.replace(/ *, */g, '');
          if (!raw || !/^[-+]?(?:[0-9]+(?:[.][0-9]+)?|[.][0-9]+)$/.test(raw) || key in (row.metrics ?? {}))
            throw Error('Ambiguous ' + key + ' in ' + anchor);
          (row.metrics ??= {})[key] = Number(raw) * scale;
        }
      }
    }
    return rows;
  },
};
export default board;
