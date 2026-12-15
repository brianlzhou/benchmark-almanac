import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'algoperf',
  paper: '2306.07179',
  terms:
    'Results from Table 14, Table 13, Table 25, Table 26 of arXiv:2306.07179. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 13 and 14 report the normalized area under each runtime performance profile. These baselines cover eight fixed workloads and omit the competition’s held-out criterion. Missing times and step counts mean the algorithm missed the target within budget.',
  stats: {
    stepScore: { name: 'Benchmark score by steps', unit: 'score', better: 'higher' },
    time1: { name: 'Criteo 1TB DLRMsmall time to target', unit: 'seconds', better: 'lower' },
    time4: { name: 'ImageNet ViT time to target', unit: 'seconds', better: 'lower' },
    time5: { name: 'LibriSpeech Conformer time to target', unit: 'seconds', better: 'lower' },
    time6: { name: 'LibriSpeech DeepSpeech time to target', unit: 'seconds', better: 'lower' },
    time8: { name: 'WMT Transformer time to target', unit: 'seconds', better: 'lower' },
    time2: { name: 'fastMRI U-Net time to target', unit: 'seconds', better: 'lower' },
    time7: { name: 'OGBG GNN time to target', unit: 'seconds', better: 'lower' },
    time3: { name: 'ImageNet ResNet-50 time to target', unit: 'seconds', better: 'lower' },
    steps1: { name: 'Criteo 1TB DLRMsmall steps to target', unit: 'count', better: 'lower' },
    steps4: { name: 'ImageNet ViT steps to target', unit: 'count', better: 'lower' },
    steps5: { name: 'LibriSpeech Conformer steps to target', unit: 'count', better: 'lower' },
    steps6: { name: 'LibriSpeech DeepSpeech steps to target', unit: 'count', better: 'lower' },
    steps8: { name: 'WMT Transformer steps to target', unit: 'count', better: 'lower' },
    steps2: { name: 'fastMRI U-Net steps to target', unit: 'count', better: 'lower' },
    steps7: { name: 'OGBG GNN steps to target', unit: 'count', better: 'lower' },
    steps3: { name: 'ImageNet ResNet-50 steps to target', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S7.T14',
      digest: '38a0910a96d56a82a44d',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 2,
      names: {
        '2': 'AdamW',
        '3': 'AdamW',
        '4': 'AdamW',
        '5': 'NadamW',
        '6': 'NadamW',
        '7': 'NadamW',
        '8': 'Nesterov',
        '9': 'Nesterov',
        '10': 'Nesterov',
        '11': 'Heavy Ball',
        '12': 'Heavy Ball',
        '13': 'Heavy Ball',
      },
      settings: {
        '2': 'Tuned β1',
        '3': 'Fixed β1 at 0.9',
        '4': 'OptList',
        '5': 'Tuned β1',
        '6': 'Fixed β1 at 0.9',
        '7': 'OptList',
        '8': 'Tuned β1',
        '9': 'Fixed β1 at 0.9',
        '10': 'OptList',
        '11': 'Tuned β1',
        '12': 'Fixed β1 at 0.9',
        '13': 'OptList',
      },
      metrics: { stepScore: 3 },
    },
    {
      anchor: 'S7.T13',
      digest: 'd4831d9a949889968fcf',
      rows: [7, 8],
      model: 0,
      score: 1,
      names: { '8': 'SAM (with Adam)' },
      setting: 'Tuned β1',
      metrics: { stepScore: 2 },
    },
  ],
};
const source = publishedArxiv(config);
type Location = [row: number, column: number, multiplier?: number, detail?: 'margin'];
const joins: { anchor: string; digest: string; at: Record<number, Record<string, Location>> }[] = [
  {
    anchor: 'A3.T25',
    digest: '469628da43f8500961bb',
    at: {
      '0': { time1: [3, 1], time4: [3, 4], time5: [3, 5], time6: [3, 6], time8: [3, 8] },
      '1': { time1: [4, 1], time2: [4, 2], time4: [4, 4], time6: [4, 6], time8: [4, 8] },
      '2': { time1: [5, 1], time2: [5, 2], time4: [5, 4], time5: [5, 5], time6: [5, 6], time8: [5, 8] },
      '3': { time1: [13, 1], time2: [13, 2], time4: [13, 4], time5: [13, 5], time6: [13, 6], time7: [13, 7], time8: [13, 8] },
      '4': { time1: [14, 1], time3: [14, 3], time4: [14, 4], time6: [14, 6], time8: [14, 8] },
      '5': { time1: [15, 1], time2: [15, 2], time4: [15, 4], time5: [15, 5], time6: [15, 6], time7: [15, 7], time8: [15, 8] },
      '8': { time2: [19, 2], time3: [19, 3] },
      '11': { time3: [9, 3], time8: [9, 8] },
      '12': { time6: [21, 6], time8: [21, 8] },
      '13': { time1: [23, 1] },
    },
  },
  {
    anchor: 'A3.T26',
    digest: '0473119ac0149241e241',
    at: {
      '0': { steps1: [3, 1], steps4: [3, 4], steps5: [3, 5], steps6: [3, 6], steps8: [3, 8] },
      '1': { steps1: [4, 1], steps2: [4, 2], steps4: [4, 4], steps6: [4, 6], steps8: [4, 8] },
      '2': { steps1: [5, 1], steps2: [5, 2], steps4: [5, 4], steps5: [5, 5], steps6: [5, 6], steps8: [5, 8] },
      '3': {
        steps1: [15, 1],
        steps2: [15, 2],
        steps4: [15, 4],
        steps5: [15, 5],
        steps6: [15, 6],
        steps7: [15, 7],
        steps8: [15, 8],
      },
      '4': { steps1: [16, 1], steps3: [16, 3], steps4: [16, 4], steps6: [16, 6], steps8: [16, 8] },
      '5': {
        steps1: [17, 1],
        steps2: [17, 2],
        steps4: [17, 4],
        steps5: [17, 5],
        steps6: [17, 6],
        steps7: [17, 7],
        steps8: [17, 8],
      },
      '8': { steps2: [21, 2], steps3: [21, 3] },
      '11': { steps3: [11, 3], steps8: [11, 8] },
      '12': { steps4: [23, 4], steps5: [23, 5], steps6: [23, 6], steps8: [23, 8] },
      '13': { steps1: [25, 1], steps3: [25, 3], steps4: [25, 4], steps5: [25, 5], steps6: [25, 6], steps8: [25, 8] },
    },
  },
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
