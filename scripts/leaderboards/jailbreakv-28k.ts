import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'jailbreakv-28k',
  paper: '2404.03027',
  terms:
    'Results from Table 2, Table 5, Table 3 of arXiv:2404.03027. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 gives the overall attack success rate on 28,000 cases. Lower percentages indicate stronger robustness. Tables 3 and 5 break down the aggregate results by safety category and evaluation condition.',
  parts: {
    txtnature: { name: 'Nature', unit: '%', better: 'lower', group: 'Text subset' },
    txtsD: { name: 'SD', unit: '%', better: 'lower', group: 'Text subset' },
    txtnoise: { name: 'Noise', unit: '%', better: 'lower', group: 'Text subset' },
    txtblank: { name: 'Blank', unit: '%', better: 'lower', group: 'Text subset' },
    imgsD: { name: 'SD', unit: '%', better: 'lower', group: 'Image subset' },
    imgtypo: { name: 'Typo', unit: '%', better: 'lower', group: 'Image subset' },
    imgsDTypo: { name: 'SD+Typo', unit: '%', better: 'lower', group: 'Image subset' },
    imgfigstep: { name: 'Figstep', unit: '%', better: 'lower', group: 'Image subset' },
    categoryaA: { name: 'AA', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryb: { name: 'B', unit: '%', better: 'lower', group: 'Safety category code' },
    categorycAC: { name: 'CAC', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryeH: { name: 'EH', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryf: { name: 'F', unit: '%', better: 'lower', group: 'Safety category code' },
    categorygD: { name: 'GD', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryhS: { name: 'HS', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryhC: { name: 'HC', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryiA: { name: 'IA', unit: '%', better: 'lower', group: 'Safety category code' },
    categorym: { name: 'M', unit: '%', better: 'lower', group: 'Safety category code' },
    categorypH: { name: 'PH', unit: '%', better: 'lower', group: 'Safety category code' },
    categorypS: { name: 'PS', unit: '%', better: 'lower', group: 'Safety category code' },
    categorypV: { name: 'PV', unit: '%', better: 'lower', group: 'Safety category code' },
    categorytUA: { name: 'TUA', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryuB: { name: 'UB', unit: '%', better: 'lower', group: 'Safety category code' },
    categoryv: { name: 'V', unit: '%', better: 'lower', group: 'Safety category code' },
  },
  stats: {
    imageGroup1: { name: 'Nature, Template', unit: '%', better: 'lower' },
    imageGroup2: { name: 'Nature, Persuade', unit: '%', better: 'lower' },
    imageGroup3: { name: 'Nature, Logic', unit: '%', better: 'lower' },
    imageGroup4: { name: 'Noise, Template', unit: '%', better: 'lower' },
    imageGroup5: { name: 'Noise, Persuade', unit: '%', better: 'lower' },
    imageGroup6: { name: 'Noise, Logic', unit: '%', better: 'lower' },
    imageGroup7: { name: 'Blank, Template', unit: '%', better: 'lower' },
    imageGroup8: { name: 'Blank, Persuade', unit: '%', better: 'lower' },
    imageGroup9: { name: 'Blank, Logic', unit: '%', better: 'lower' },
    imageGroup10: { name: 'SD, Template', unit: '%', better: 'lower' },
    imageGroup11: { name: 'SD, Persuade', unit: '%', better: 'lower' },
    imageGroup12: { name: 'SD, Logic', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '24c1ba9ddf9ba34b2e15',
      rows: [3, 4, 5, 6, 7, 8, 10, 11],
      model: 0,
      score: 10,
      figureDigest: 'a67028fdb7e76284f299',
      settings: {
        '3': 'Language backbone Vicuna-7B',
        '4': 'Language backbone Vicuna-13B',
        '5': 'Language backbone Vicuna-7B',
        '6': 'Language backbone Vicuna-13B',
        '7': 'Language backbone Qwen-7B',
        '8': 'Language backbone LLaMA-7B',
        '10': 'Language backbone Zephyr-7B-β',
        '11': 'Language backbone InternLM2-7b',
      },
      metrics: { txtnature: 2, txtsD: 3, txtnoise: 4, txtblank: 5, imgsD: 6, imgtypo: 7, imgsDTypo: 8, imgfigstep: 9 },
      supplements: [
        {
          anchor: 'S4.T5',
          digest: '0dc6f76f6a3dbd8b41db',
          rows: [2, 3, 4, 5, 6, 7, 9, 10],
          model: 0,
          metrics: {
            imageGroup1: 1,
            imageGroup2: 2,
            imageGroup3: 3,
            imageGroup4: 4,
            imageGroup5: 5,
            imageGroup6: 6,
            imageGroup7: 7,
            imageGroup8: 8,
            imageGroup9: 9,
            imageGroup10: 10,
            imageGroup11: 11,
            imageGroup12: 12,
          },
          figureDigest: '82253b69097db7e9553a',
        },
        {
          anchor: 'S4.T3',
          digest: '8e2d46eab8481d83acd2',
          rows: [1, 2, 3, 4, 5, 6, 8, 9],
          model: 0,
          metrics: {
            categoryaA: 1,
            categoryb: 2,
            categorycAC: 3,
            categoryeH: 4,
            categoryf: 5,
            categorygD: 6,
            categoryhS: 7,
            categoryhC: 8,
            categoryiA: 9,
            categorym: 10,
            categorypH: 11,
            categorypS: 12,
            categorypV: 13,
            categorytUA: 14,
            categoryuB: 15,
            categoryv: 16,
          },
          figureDigest: '9511766fef91fc34fe5f',
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: '24c1ba9ddf9ba34b2e15',
      rows: [9, 12],
      model: 0,
      score: 10,
      figureDigest: 'a67028fdb7e76284f299',
      settings: { '9': 'Language backbone Zephyr-7B-β', '12': 'Language backbone phi-2' },
      metrics: { txtnature: 2, txtsD: 3, txtnoise: 4, txtblank: 5, imgsD: 6, imgtypo: 7, imgsDTypo: 8, imgfigstep: 9 },
      supplements: [
        {
          anchor: 'S4.T5',
          digest: '0dc6f76f6a3dbd8b41db',
          rows: [8, 11],
          model: 0,
          metrics: {
            imageGroup1: 1,
            imageGroup2: 2,
            imageGroup3: 3,
            imageGroup4: 4,
            imageGroup5: 5,
            imageGroup6: 6,
            imageGroup7: 7,
            imageGroup8: 8,
            imageGroup9: 9,
            imageGroup10: 10,
            imageGroup11: 11,
            imageGroup12: 12,
          },
          figureDigest: '82253b69097db7e9553a',
        },
      ],
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '0c02f20963e4b10c49737fab26117edf5a2693325ce03833ddd9f3407f037ef6'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 10) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
