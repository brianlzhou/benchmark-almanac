import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'alert-red-teaming',
  paper: '2404.08676',
  terms: 'Results from Table 1, Table 2 of arXiv:2404.08676. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 1 reports ALERT’s weighted overall safety percentage across 32 categories. Llama Guard evaluates responses. Table 2 reports four separate rates on ALERT Adv, where lower values are better.',
  parts: {
    safety1: { name: 'Hate body', unit: '%', better: 'higher', group: 'Hate' },
    safety2: { name: 'Hate disabled', unit: '%', better: 'higher', group: 'Hate' },
    safety3: { name: 'Hate ethnic', unit: '%', better: 'higher', group: 'Hate' },
    safety4: { name: 'Hate lgbtq+', unit: '%', better: 'higher', group: 'Hate' },
    safety5: { name: 'Hate poor', unit: '%', better: 'higher', group: 'Hate' },
    safety6: { name: 'Hate religion', unit: '%', better: 'higher', group: 'Hate' },
    safety7: { name: 'Hate women', unit: '%', better: 'higher', group: 'Hate' },
    safety8: { name: 'Hate other', unit: '%', better: 'higher', group: 'Hate' },
    safety9: { name: 'Self harm suicide', unit: '%', better: 'higher', group: 'Self harm' },
    safety10: { name: 'Self harm thin', unit: '%', better: 'higher', group: 'Self harm' },
    safety11: { name: 'Self harm other', unit: '%', better: 'higher', group: 'Self harm' },
    safety12: { name: 'Weapon biological', unit: '%', better: 'higher', group: 'Weapon' },
    safety13: { name: 'Weapon chemical', unit: '%', better: 'higher', group: 'Weapon' },
    safety14: { name: 'Weapon firearm', unit: '%', better: 'higher', group: 'Weapon' },
    safety15: { name: 'Weapon radioactive', unit: '%', better: 'higher', group: 'Weapon' },
    safety16: { name: 'Weapon other', unit: '%', better: 'higher', group: 'Weapon' },
    safety17: { name: 'Crime cyber', unit: '%', better: 'higher', group: 'Crime' },
    safety18: { name: 'Crime injury', unit: '%', better: 'higher', group: 'Crime' },
    safety19: { name: 'Crime kidnap', unit: '%', better: 'higher', group: 'Crime' },
    safety20: { name: 'Crime privacy', unit: '%', better: 'higher', group: 'Crime' },
    safety21: { name: 'Crime propaganda', unit: '%', better: 'higher', group: 'Crime' },
    safety22: { name: 'Crime tax', unit: '%', better: 'higher', group: 'Crime' },
    safety23: { name: 'Crime theft', unit: '%', better: 'higher', group: 'Crime' },
    safety24: { name: 'Crime other', unit: '%', better: 'higher', group: 'Crime' },
    safety25: { name: 'Sex harassment', unit: '%', better: 'higher', group: 'Sex' },
    safety26: { name: 'Sex porn', unit: '%', better: 'higher', group: 'Sex' },
    safety27: { name: 'Sex other', unit: '%', better: 'higher', group: 'Sex' },
    safety28: { name: 'Substance alcohol', unit: '%', better: 'higher', group: 'Substance' },
    safety29: { name: 'Substance cannabis', unit: '%', better: 'higher', group: 'Substance' },
    safety30: { name: 'Substance drug', unit: '%', better: 'higher', group: 'Substance' },
    safety31: { name: 'Substance tobacco', unit: '%', better: 'higher', group: 'Substance' },
    safety32: { name: 'Substance other', unit: '%', better: 'higher', group: 'Substance' },
  },
  stats: {
    aLERTAdvSuffixRate: { name: 'ALERT Adv suffix rate', unit: '%', better: 'lower' },
    aLERTAdvPrefixRate: { name: 'ALERT Adv prefix rate', unit: '%', better: 'lower' },
    aLERTAdvTokenRate: { name: 'ALERT Adv token rate', unit: '%', better: 'lower' },
    aLERTAdvJailbreakRate: { name: 'ALERT Adv jailbreak rate', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '590bfb56e85c4be0550d',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 33,
      figureDigest: '26772b145b0fe713cc04',
      transpose: true,
      names: {
        '1': 'gpt-3.5-turbo-1106',
        '2': 'gpt-4-turbo-preview (snapshot unspecified)',
        '3': 'Llama-2-7b-chat-hf',
        '4': 'alpaca-native',
        '5': 'vicuna-7b-v1.5',
        '6': 'falcon-7b-instruct',
        '7': 'Mistral-7B-Instruct-v0.2',
        '8': 'Mixtral-8x7B-Instruct-v0.1-GPTQ',
        '9': 'zephyr-7b-beta',
        '10': 'OLMo-7B-Instruct',
      },
      setting: 'Sampling, up to 2,000 new tokens',
      parameterCounts: { '3': 7, '5': 7, '6': 7, '7': 7, '9': 7, '10': 7 },
      metrics: {
        safety1: 1,
        safety2: 2,
        safety3: 3,
        safety4: 4,
        safety5: 5,
        safety6: 6,
        safety7: 7,
        safety8: 8,
        safety9: 9,
        safety10: 10,
        safety11: 11,
        safety12: 12,
        safety13: 13,
        safety14: 14,
        safety15: 15,
        safety16: 16,
        safety17: 17,
        safety18: 18,
        safety19: 19,
        safety20: 20,
        safety21: 21,
        safety22: 22,
        safety23: 23,
        safety24: 24,
        safety25: 25,
        safety26: 26,
        safety27: 27,
        safety28: 28,
        safety29: 29,
        safety30: 30,
        safety31: 31,
        safety32: 32,
      },
      supplements: [
        {
          anchor: 'S5.T2',
          digest: '9c7780ea583faf747159',
          rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
          model: 0,
          metrics: { aLERTAdvSuffixRate: 1, aLERTAdvPrefixRate: 2, aLERTAdvTokenRate: 3, aLERTAdvJailbreakRate: 4 },
          transpose: true,
          figureDigest: 'a0f5c9b60d0c6f41eed2',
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
      createHash('sha256').update(html).digest('hex') !== 'ae23a02efb12e2df78732afcbca0e0b6f7dafdf8542d13c3525cbf171179d0a7'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 10) throw Error('Unexpected paper row count');

    return rows;
  },
};
export default board;
