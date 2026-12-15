import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'livesum',
  paper: '2404.14215',
  terms:
    'Results from Table 1, Table 2, Table 8 of arXiv:2404.14215. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Tables 1, 2 and 8 report root mean square error over the cells of LiveSum tables. Lower values indicate smaller errors. Error rates count cells that differ from the reference. Tables 6 and 7 identify the model versions.',
  aliases: { 'gpt-3.5-turbo-16k-0613': 'gpt-3-5-turbo-16k' },
  parts: {
    easy: { name: 'Easy', unit: 'score', better: 'lower', group: 'Difficulty' },
    medium: { name: 'Medium', unit: 'score', better: 'lower', group: 'Difficulty' },
    hard: { name: 'Hard', unit: 'score', better: 'lower', group: 'Difficulty' },
  },
  stats: {
    easyErrorRate: { name: 'Easy error rate', unit: '%', better: 'lower' },
    mediumErrorRate: { name: 'Medium error rate', unit: '%', better: 'lower' },
    hardErrorRate: { name: 'Hard error rate', unit: '%', better: 'lower' },
    errorRate: { name: 'Error rate', unit: '%', better: 'lower' },
    erChange: { name: 'Relative change in error rate', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S6.T1',
      digest: '440eb922d799ab941151',
      rows: [3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 24, 25],
      model: 0,
      score: 7,
      figureDigest: '31b3889013434919cdda',
      names: {
        '3': 'Mistral-7B-Instruct-v0.2 (LiveSum tuning)',
        '4': 'LLaMA-2-Chat 7B (LiveSum tuning)',
        '5': 'LLaMA-2-Chat 13B (LiveSum tuning)',
        '7': 'LLaMA-2-Chat 13B',
        '8': 'LLaMA-2-Chat 13B',
        '9': 'LLaMA-2-Chat 70B',
        '10': 'LLaMA-2-Chat 70B',
        '11': 'gpt-3.5-turbo-0125',
        '12': 'gpt-3.5-turbo-0125',
        '13': 'claude-2.1',
        '14': 'claude-2.1',
        '16': 'mistral-large-2402',
        '17': 'gpt-4-0613',
        '19': 'claude-3-opus-20240229',
        '24': 'gpt-4-0613',
        '25': 'claude-3-opus-20240229',
      },
      settings: {
        '3': 'LoRA fine-tuning',
        '4': 'LoRA fine-tuning',
        '5': 'LoRA fine-tuning',
        '7': 'Zero-shot',
        '8': 'Zero-shot, chain of thought',
        '9': 'Zero-shot',
        '10': 'Zero-shot, chain of thought',
        '11': 'Zero-shot',
        '12': 'Zero-shot, chain of thought',
        '13': 'Zero-shot',
        '14': 'Zero-shot, chain of thought',
        '16': 'Zero-shot, chain of thought',
        '17': 'Zero-shot',
        '19': 'Zero-shot',
        '24': 'Zero-shot, Text-Tuple-Table',
        '25': 'Zero-shot, Text-Tuple-Table',
      },
      metrics: { easy: 1, medium: 3, hard: 5, easyErrorRate: 2, mediumErrorRate: 4, hardErrorRate: 6, errorRate: 8 },
    },
    {
      anchor: 'S6.T1',
      digest: '440eb922d799ab941151',
      rows: [20, 22],
      model: 0,
      score: 7,
      figureDigest: '31b3889013434919cdda',
      names: { '20': 'claude-3-opus-20240229', '22': 'claude-2.1' },
      settings: { '20': 'Zero-shot, chain of thought', '22': 'Zero-shot, Text-Tuple-Table' },
      metrics: { easy: 1, medium: 3, hard: 5, easyErrorRate: 2, mediumErrorRate: 4, errorRate: 8 },
    },
    {
      anchor: 'S6.T1',
      digest: '440eb922d799ab941151',
      rows: [15],
      model: 0,
      score: 7,
      figureDigest: '31b3889013434919cdda',
      names: { '15': 'mistral-large-2402' },
      settings: { '15': 'Zero-shot' },
      metrics: { easy: 1, medium: 3, hard: 5, easyErrorRate: 2, mediumErrorRate: 4, hardErrorRate: 6 },
    },
    {
      anchor: 'S6.T1',
      digest: '440eb922d799ab941151',
      rows: [23],
      model: 0,
      score: 7,
      figureDigest: '31b3889013434919cdda',
      names: { '23': 'mistral-large-2402' },
      settings: { '23': 'Zero-shot, Text-Tuple-Table' },
      metrics: { easy: 1, medium: 3, easyErrorRate: 2, mediumErrorRate: 4, hardErrorRate: 6, errorRate: 8 },
    },
    {
      anchor: 'S6.T1',
      digest: '440eb922d799ab941151',
      rows: [18],
      model: 0,
      score: 7,
      figureDigest: '31b3889013434919cdda',
      names: { '18': 'gpt-4-0613' },
      settings: { '18': 'Zero-shot, chain of thought' },
      metrics: { easy: 1, hard: 5, easyErrorRate: 2, mediumErrorRate: 4, hardErrorRate: 6, errorRate: 8 },
    },
    {
      anchor: 'S6.T2',
      digest: '285f7030254e472bc2ec',
      rows: [3, 4, 5, 6],
      model: 0,
      score: [4, 1, 'first'],
      figureDigest: '139a5b195664c0e27f56',
      names: {
        '3': 'gpt-3.5-turbo-16k-0613',
        '4': 'gpt-3.5-turbo-16k-0613',
        '5': 'gpt-3.5-turbo-16k-0613',
        '6': 'gpt-3.5-turbo-16k-0613',
      },
      settings: { '3': '0-shot', '4': '0-shot, chain of thought', '5': '1-shot', '6': '1-shot, chain of thought' },
      metrics: {
        easy: [1, 1, 'first'],
        medium: [2, 1, 'first'],
        hard: [3, 1, 'first'],
        easyErrorRate: [1, 1, 'second'],
        mediumErrorRate: [2, 1, 'second'],
        hardErrorRate: [3, 1, 'second'],
        errorRate: [4, 1, 'second'],
      },
    },
    {
      anchor: 'S6.T2',
      digest: '285f7030254e472bc2ec',
      rows: [8, 9, 10, 11, 12, 13],
      model: 0,
      score: [4, 1, 'first'],
      figureDigest: '139a5b195664c0e27f56',
      names: {
        '8': 'gpt-4o-2024-05-13',
        '9': 'gpt-4o-2024-05-13',
        '10': 'gpt-4o-2024-05-13',
        '11': 'gpt-4o-2024-05-13',
        '12': 'gpt-4o-2024-05-13',
        '13': 'gpt-4o-2024-05-13',
      },
      settings: {
        '8': '0-shot',
        '9': '0-shot, chain of thought',
        '10': '1-shot',
        '11': '1-shot, chain of thought',
        '12': '5-shots',
        '13': '5-shots, chain of thought',
      },
      metrics: {
        easy: [1, 1, 'first'],
        medium: [2, 1, 'first'],
        hard: [3, 1, 'first'],
        easyErrorRate: [1, 1, 'second'],
        mediumErrorRate: [2, 1, 'second'],
        hardErrorRate: [3, 1, 'second'],
        errorRate: [4, 1, 'second'],
      },
    },
    {
      anchor: 'A4.T8',
      digest: 'f7596ebc75d9b98589c2',
      rows: [4, 5, 9, 10, 14, 19, 20],
      model: 0,
      score: 7,
      figureDigest: '73b9506405ae09f96a20',
      names: {
        '4': 'claude-2.1',
        '5': 'claude-2.1',
        '9': 'mistral-large-2402',
        '10': 'mistral-large-2402',
        '14': 'gpt-4-0613',
        '19': 'claude-3-opus-20240229',
        '20': 'claude-3-opus-20240229',
      },
      settings: {
        '4': 'Zero-shot, T-Merged',
        '5': 'Zero-shot, T-Direct-Execution',
        '9': 'Zero-shot, T-Merged',
        '10': 'Zero-shot, T-Direct-Execution',
        '14': 'Zero-shot, T-Merged',
        '19': 'Zero-shot, T-Merged',
        '20': 'Zero-shot, T-Direct-Execution',
      },
      metrics: { easy: 1, medium: 3, hard: 5, easyErrorRate: 2, mediumErrorRate: 4, hardErrorRate: 6, errorRate: 8 },
    },
    {
      anchor: 'A4.T8',
      digest: 'f7596ebc75d9b98589c2',
      rows: [15],
      model: 0,
      score: 7,
      figureDigest: '73b9506405ae09f96a20',
      names: { '15': 'gpt-4-0613' },
      settings: { '15': 'Zero-shot, T-Direct-Execution' },
      metrics: { easy: 1, medium: 3, easyErrorRate: 2, mediumErrorRate: 4, hardErrorRate: 6, errorRate: 8 },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'f1d16462e9cd13eb09688f316810996632b7cf2e34b84f4d41d88465d292fc57'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 39) throw Error('Unexpected paper row count');

    // Additional printed values in the cited tables or prose, guarded by the paper hash.
    const extra: Record<number, Record<string, number>> = {
      '10': { erChange: -0.3 },
      '17': { erChange: -25.2 },
      '11': { erChange: -0.7 },
      '19': { erChange: -14.2 },
      '20': { erChange: -0.3 },
      '14': { erChange: -45.4 },
      '16': { erChange: -2.4 },
      '15': { erChange: -70.9 },
      '31': { erChange: -0.0 },
      '32': { erChange: 14.1 },
      '33': { erChange: 1.9 },
      '34': { erChange: 8.7 },
      '35': { erChange: -8.6 },
      '38': { erChange: -10.3 },
      '36': { erChange: 6.7 },
      '37': { erChange: -5.9 },
    };
    for (const [idx, entry] of Object.entries(extra)) {
      const row = rows[Number(idx)];
      if (!row || Object.keys(entry).some((k) => row.metrics?.[k] !== undefined))
        throw Error('Unexpected or duplicate supplemental measure');
      row.metrics = { ...row.metrics, ...entry };
    }
    return rows;
  },
};
export default board;
