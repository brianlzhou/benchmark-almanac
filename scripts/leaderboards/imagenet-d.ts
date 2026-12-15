import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'imagenet-d',
  paper: '2403.18775',
  terms:
    'Results from Table 7, Table 4, Table 6 of arXiv:2403.18775. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 7 reports total ImageNet-D accuracy and changes from ImageNet in percentage points. Classifiers predict the top category. Visual question answering models choose between two categories. Tables 4 and 6 compare training variants.',
  aliases: { 'LLaVa-1.5 (Vicuna 13B)': 'llava-v1-5-13b' },
  parts: {
    background: { name: 'Background', unit: '%', better: 'higher', group: 'Nuisance' },
    texture: { name: 'Texture', unit: '%', better: 'higher', group: 'Nuisance' },
    material: { name: 'Material', unit: '%', better: 'higher', group: 'Nuisance' },
  },
  stats: {
    backgroundChange: { name: 'Background change (percentage points)', unit: 'score', better: 'higher' },
    textureChange: { name: 'Texture change (percentage points)', unit: 'score', better: 'higher' },
    materialChange: { name: 'Material change (percentage points)', unit: 'score', better: 'higher' },
    totalChange: { name: 'Total change (percentage points)', unit: 'score', better: 'higher' },
    baselineAccuracy: { name: 'ImageNet accuracy', unit: '%', better: 'higher' },
    changeFromBaseline: { name: 'Change from the training baseline (percentage points)', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S7.T7',
      digest: '8d42ec103c08efd02a5e',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
      model: 1,
      score: 9,
      figureDigest: '21e361abf418355cf848',
      names: {
        '2': 'VGG11',
        '3': 'VGG13',
        '4': 'VGG16',
        '5': 'VGG19',
        '6': 'ResNet18',
        '7': 'ResNet34',
        '8': 'ResNet101',
        '9': 'ResNet152',
        '10': 'Densenet121',
        '11': 'Densenet161',
        '12': 'Densenet169',
        '13': 'Densenet201',
        '14': 'Wideresnet50',
        '15': 'Wideresnet101',
        '16': 'ViT-B/32',
        '17': 'ViT-B/16',
        '18': 'ViT-L/16',
        '19': 'CLIP RN101',
        '20': 'CLIP ViT-B/32',
        '21': 'CLIP ViT-B/16',
        '22': 'MiniGPT-4 (Vicuna 13B)',
        '23': 'LLaVa (Vicuna 13B)',
        '24': 'LLaVa-1.5 (Vicuna 13B)',
        '25': 'LLaVa-NeXT (Vicuna 13B)',
        '26': 'LLaVa-NeXT (Hermes-Yi-34B)',
      },
      settings: {
        '2': 'Pretrained classification',
        '3': 'Pretrained classification',
        '4': 'Pretrained classification',
        '5': 'Pretrained classification',
        '6': 'Pretrained classification',
        '7': 'Pretrained classification',
        '8': 'Pretrained classification',
        '9': 'Pretrained classification',
        '10': 'Pretrained classification',
        '11': 'Pretrained classification',
        '12': 'Pretrained classification',
        '13': 'Pretrained classification',
        '14': 'Pretrained classification',
        '15': 'Pretrained classification',
        '16': 'Pretrained classification',
        '17': 'Pretrained classification',
        '18': 'Pretrained classification',
        '19': 'Zero-shot classification',
        '20': 'Zero-shot classification',
        '21': 'Zero-shot classification',
        '22': 'Two-choice visual question answering',
        '23': 'Two-choice visual question answering',
        '24': 'Two-choice visual question answering',
        '25': 'Two-choice visual question answering',
        '26': 'Two-choice visual question answering',
      },
      metrics: {
        background: 6,
        texture: 7,
        material: 8,
        backgroundChange: [6, 1, 'parentheses'],
        textureChange: [7, 1, 'parentheses'],
        materialChange: [8, 1, 'parentheses'],
        totalChange: [9, 1, 'parentheses'],
        baselineAccuracy: 2,
      },
    },
    {
      anchor: 'S4.T4',
      digest: '0a9423a3a694675398ce',
      rows: [1],
      model: 0,
      score: 3,
      figureDigest: '67d78ea7fe1df9dc9159',
      names: { '1': 'ResNet50' },
      settings: { '1': 'Augmentation, Baseline' },
      metrics: { baselineAccuracy: 1 },
    },
    {
      anchor: 'S4.T4',
      digest: '0a9423a3a694675398ce',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 3,
      figureDigest: '67d78ea7fe1df9dc9159',
      names: { '2': 'ResNet50', '3': 'ResNet50', '4': 'ResNet50', '5': 'ResNet50' },
      settings: {
        '2': 'Augmentation, SIN',
        '3': 'Augmentation, Augmix',
        '4': 'Augmentation, ANT',
        '5': 'Augmentation, DeepAugment',
      },
      metrics: { baselineAccuracy: 1, changeFromBaseline: [3, 1, 'parentheses'] },
    },
    {
      anchor: 'S4.T6',
      digest: 'd54eb6de8f20a56cfd9f',
      rows: [1],
      model: 0,
      score: 4,
      figureDigest: '7b9a00092c1367985c25',
      names: { '1': 'ResNet18' },
      settings: { '1': 'Fine-tuning, no extra data' },
      metrics: { baselineAccuracy: 2 },
    },
    {
      anchor: 'S4.T6',
      digest: 'd54eb6de8f20a56cfd9f',
      rows: [2, 3],
      model: 0,
      score: 4,
      figureDigest: '7b9a00092c1367985c25',
      names: { '2': 'ResNet18', '3': 'ResNet18' },
      settings: { '2': 'Fine-tuning, ImageNet extra data', '3': 'Fine-tuning, Synthetic-easy extra data' },
      metrics: { baselineAccuracy: 2, changeFromBaseline: [4, 1, 'parentheses'] },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'bed2911ab1596fe534a92b55acc11d6b3ddbee4a29a0f3d2deeed0d422461d14'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 33) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
