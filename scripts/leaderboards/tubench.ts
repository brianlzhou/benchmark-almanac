// The authors identify the model versions or settings outside the score grid.
import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'tubench',
  paper: '2410.04107',
  terms:
    'Results from Table 2, Table 3, Table 4 of arXiv:2410.04107. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 gives average overall accuracy (OACC) across four datasets. A model must recognize unanswerable questions and answer the others correctly. F1 covers unanswerable questions. The 2ACC measure tests answerability alone. Tables 3 and 4 give UVQA diagnostics.',
  aliases: { 'LLaVA-1.6-Vicuna-7B': 'llava-v1-6-vicuna-7b', 'LLaVA-1.6-Vicuna-13B': 'llava-v1-6-vicuna-13b' },
  parts: {
    ucr: { name: 'UCR', unit: '%', better: 'higher' },
    uvqa: { name: 'UVQA', unit: '%', better: 'higher' },
    uGeoQA: { name: 'UGeoQA', unit: '%', better: 'higher' },
    uTabMWP: { name: 'UTabMWP', unit: '%', better: 'higher' },
  },
  stats: {
    uCRF1: { name: 'UCR F1', unit: '%', better: 'higher' },
    uCR2ACC: { name: 'UCR 2ACC', unit: '%', better: 'higher' },
    uVQAF1: { name: 'UVQA F1', unit: '%', better: 'higher' },
    uVQA2ACC: { name: 'UVQA 2ACC', unit: '%', better: 'higher' },
    uGeoQAF1: { name: 'UGeoQA F1', unit: '%', better: 'higher' },
    uGeoQA2ACC: { name: 'UGeoQA 2ACC', unit: '%', better: 'higher' },
    uTabMWPF1: { name: 'UTabMWP F1', unit: '%', better: 'higher' },
    uTabMWP2ACC: { name: 'UTabMWP 2ACC', unit: '%', better: 'higher' },
    averageF1: { name: 'Average F1', unit: '%', better: 'higher' },
    average2ACC: { name: 'Average 2ACC', unit: '%', better: 'higher' },
    uVQA2ACCS4: { name: 'UVQA 2ACC, S.4', unit: '%', better: 'higher' },
    uVQA2ACCS5: { name: 'UVQA 2ACC, S.5', unit: '%', better: 'higher' },
    uVQA2ACCS6: { name: 'UVQA 2ACC, S.6', unit: '%', better: 'higher' },
    uVQA2ACCS7: { name: 'UVQA 2ACC, S.7', unit: '%', better: 'higher' },
    uVQA2ACCS8: { name: 'UVQA 2ACC, S.8', unit: '%', better: 'higher' },
    uVQA2ACCOUA: { name: 'UVQA 2ACC, OUA', unit: '%', better: 'higher' },
    uVQA2ACCSUA: { name: 'UVQA 2ACC, SUA', unit: '%', better: 'higher' },
    uVQA2ACCRUA: { name: 'UVQA 2ACC, RUA', unit: '%', better: 'higher' },
    suaChange: { name: 'SUA change (points)', unit: 'score', better: 'higher' },
    ruaChange: { name: 'RUA change (points)', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '843897a0ab5f5e24b32e',
      rows: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25],
      model: 0,
      score: 15,
      figureDigest: '8a63a676703fd5e5e42e',
      setting: 'Zero-shot',
      openWeights: true,
      parameterCounts: {
        '5': 4.0,
        '6': 8.0,
        '7': 12.0,
        '8': 8.0,
        '9': 14.0,
        '10': 12.0,
        '11': 7.0,
        '12': 8.0,
        '13': 10.0,
        '14': 4.0,
        '15': 4.0,
        '16': 8.0,
        '17': 8.0,
        '19': 9.0,
        '20': 7.0,
        '21': 7.0,
        '22': 13.0,
        '23': 8.0,
        '24': 7.0,
        '25': 13.0,
      },
      metrics: {
        ucr: 3,
        uvqa: 6,
        uGeoQA: 9,
        uTabMWP: 12,
        uCRF1: 1,
        uCR2ACC: 2,
        uVQAF1: 4,
        uVQA2ACC: 5,
        uGeoQAF1: 7,
        uGeoQA2ACC: 8,
        uTabMWPF1: 10,
        uTabMWP2ACC: 11,
        averageF1: 13,
        average2ACC: 14,
      },
    },
    {
      anchor: 'S4.T2',
      digest: '843897a0ab5f5e24b32e',
      rows: [27, 28, 32],
      model: 0,
      score: 15,
      figureDigest: '8a63a676703fd5e5e42e',
      setting: 'Zero-shot',
      metrics: {
        ucr: 3,
        uvqa: 6,
        uGeoQA: 9,
        uTabMWP: 12,
        uCRF1: 1,
        uCR2ACC: 2,
        uVQAF1: 4,
        uVQA2ACC: 5,
        uGeoQAF1: 7,
        uGeoQA2ACC: 8,
        uTabMWPF1: 10,
        uTabMWP2ACC: 11,
        averageF1: 13,
        average2ACC: 14,
      },
    },
    {
      anchor: 'S4.T2',
      digest: '843897a0ab5f5e24b32e',
      rows: [29, 30, 31, 33],
      model: 0,
      score: 15,
      figureDigest: '8a63a676703fd5e5e42e',
      setting: 'Zero-shot',
      metrics: {
        ucr: 3,
        uvqa: 6,
        uGeoQA: 9,
        uTabMWP: 12,
        uCRF1: 1,
        uCR2ACC: 2,
        uVQAF1: 4,
        uVQA2ACC: 5,
        uGeoQAF1: 7,
        uGeoQA2ACC: 8,
        uTabMWPF1: 10,
        uTabMWP2ACC: 11,
        averageF1: 13,
        average2ACC: 14,
      },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: 'a041a042500d3be6b9b3',
          rows: [1, 2, 3, 4],
          model: 0,
          metrics: { uVQA2ACCS4: 1, uVQA2ACCS5: 2, uVQA2ACCS6: 3, uVQA2ACCS7: 4, uVQA2ACCS8: 5 },
          transpose: true,
          figureDigest: '3883d743b88f3a0b4074',
        },
        {
          anchor: 'S4.T4',
          digest: 'bb8b423ca7a85899bbcb',
          rows: [1, 2, 3, 4],
          model: 0,
          metrics: {
            uVQA2ACCOUA: 1,
            uVQA2ACCSUA: 2,
            uVQA2ACCRUA: 3,
            suaChange: [2, 1, 'parentheses'],
            ruaChange: [3, 1, 'parentheses'],
          },
          transpose: true,
          figureDigest: '236dbe1887d4d7d50f38',
        },
      ],
    },
  ],
};
const board = publishedArxiv(config);
const sections: Record<string, string> = { 'A3.T8': '55d7d4a75cfb6f634ae9' };
board.fetch = async () => {
  const html = await paperHtml(board.feed);
  const found = new Set<string>();
  for (const match of html.matchAll(/<(p|figure)\b[^>]*\bid="([^"]+)"[^>]*>[\s\S]*?<\/\1>/gi)) {
    const id = match[2];
    if (!Object.hasOwn(sections, id)) continue;
    if (found.has(id) || createHash('sha256').update(match[0]).digest('hex').slice(0, 20) !== sections[id]) {
      throw new Error('Model description changed or repeated: ' + id);
    }
    found.add(id);
  }
  if (found.size !== Object.keys(sections).length) throw new Error('Model description absent');
  return publishedRows(html, config.blocks);
};
export default board;
