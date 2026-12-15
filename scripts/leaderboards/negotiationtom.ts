import { createHash } from 'node:crypto';
import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';

// Include the model list, protocol notes and captions in the source check.
const source: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'negotiationtom',
  paper: '2404.13627',
  terms:
    'Results from Table 4, Table 8, Table 5 of arXiv:2404.13627. The paper lists the arXiv.org perpetual non-exclusive license. The discussion of Table 4 gives intention consistency for all models.',
  headline:
    'Table 4 reports exact match across desire, belief and intention for the same information in a negotiation. Conversation consistency requires correct answers throughout the dialogue. Table 8 gives label-level intention F1.',
  aliases: { 'Claude-v1.3': 'claude-1-3', 'Claude-v2.1': 'claude-2-1' },
  parts: {
    desireExactMatch: { name: 'Desire exact match', unit: '%', better: 'higher', group: 'Mental state' },
    beliefExactMatch: { name: 'Belief exact match', unit: '%', better: 'higher', group: 'Mental state' },
  },
  stats: {
    intentionMicroF1: { name: 'Intention micro F1', unit: '%', better: 'higher' },
    intentionMacroF1: { name: 'Intention macro F1', unit: '%', better: 'higher' },
    desireConsistency: { name: 'Desire consistency', unit: '%', better: 'higher' },
    beliefConsistency: { name: 'Belief consistency', unit: '%', better: 'higher' },
    buildRapportF1: { name: 'Build rapport F1', unit: '%', better: 'higher' },
    showEmpathyF1: { name: 'Show empathy F1', unit: '%', better: 'higher' },
    promoteCoordinationF1: { name: 'Promote coordination F1', unit: '%', better: 'higher' },
    callOutFairnessF1: { name: 'Call out fairness F1', unit: '%', better: 'higher' },
    undermineRequirementsF1: { name: 'Undermine requirements F1', unit: '%', better: 'higher' },
    discoverPreferenceF1: { name: 'Discover preference F1', unit: '%', better: 'higher' },
    describeNeedF1: { name: 'Describe need F1', unit: '%', better: 'higher' },
    noNeedF1: { name: 'No need F1', unit: '%', better: 'higher' },
    noIntentionF1: { name: 'No intention F1', unit: '%', better: 'higher' },
    rankingDesire: { name: 'Ranking desire', unit: '%', better: 'higher' },
    rankingBelief: { name: 'Ranking belief', unit: '%', better: 'higher' },
    individualDesire: { name: 'Individual desire', unit: '%', better: 'higher' },
    individualBelief: { name: 'Individual belief', unit: '%', better: 'higher' },
    intentionConsistency: { name: 'Intention consistency', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T4',
      digest: '6b99be4043c54c085b82',
      rows: [2, 3, 5, 6, 8, 9, 11, 12, 15, 18],
      model: 0,
      score: 5,
      figureDigest: 'c74e22c3c3fc71822859',
      names: {
        '2': 'Llama-2-13B-Chat',
        '3': 'Llama-2-13B-Chat',
        '5': 'Llama-2-70B-Chat',
        '6': 'Llama-2-70B-Chat',
        '8': 'Claude-v1.3',
        '9': 'Claude-v1.3',
        '11': 'Claude-v2.1',
        '12': 'Claude-v2.1',
        '15': 'gpt-3.5-turbo-0613',
        '18': 'gpt-4-0613',
      },
      settings: {
        '2': 'Zero-shot, temperature 0.5, top-p 0.9',
        '3': 'Zero-shot, chain of thought, temperature 0.5, top-p 0.9',
        '5': 'Zero-shot, temperature 0.5, top-p 0.9',
        '6': 'Zero-shot, chain of thought, temperature 0.5, top-p 0.9',
        '8': 'Zero-shot, temperature 0.5, top-p 1',
        '9': 'Zero-shot, chain of thought, temperature 0.5, top-p 1',
        '11': 'Zero-shot, temperature 0.5, top-p 1',
        '12': 'Zero-shot, chain of thought, temperature 0.5, top-p 1',
        '15': 'Zero-shot, chain of thought, temperature 1, top-p 1',
        '18': 'Zero-shot, chain of thought, temperature 1, top-p 1',
      },
      parameterCounts: { '2': 13, '3': 13, '5': 70, '6': 70 },
      metrics: {
        desireExactMatch: 1,
        beliefExactMatch: 2,
        intentionMicroF1: 3,
        intentionMacroF1: 4,
        desireConsistency: 6,
        beliefConsistency: 7,
      },
      supplements: [
        {
          anchor: 'A3.T8',
          digest: '4c3da9ca8f1918e8ea0f',
          rows: [1, 2, 3, 4, 5, 6, 7, 8, 10, 12],
          model: 0,
          metrics: {
            buildRapportF1: 1,
            showEmpathyF1: 2,
            promoteCoordinationF1: 3,
            callOutFairnessF1: 4,
            undermineRequirementsF1: 5,
            discoverPreferenceF1: 6,
            describeNeedF1: 7,
            noNeedF1: 8,
            noIntentionF1: 9,
          },
          figureDigest: 'd882b86a92e18cbd433f',
        },
      ],
    },
    {
      anchor: 'S3.T4',
      digest: '6b99be4043c54c085b82',
      rows: [14, 17],
      model: 0,
      score: 5,
      figureDigest: 'c74e22c3c3fc71822859',
      names: { '14': 'gpt-3.5-turbo-0613', '17': 'gpt-4-0613' },
      settings: { '14': 'Zero-shot, temperature 1, top-p 1', '17': 'Zero-shot, temperature 1, top-p 1' },
      parameterCounts: {},
      metrics: {
        desireExactMatch: 1,
        beliefExactMatch: 2,
        intentionMicroF1: 3,
        intentionMacroF1: 4,
        desireConsistency: 6,
        beliefConsistency: 7,
      },
      supplements: [
        {
          anchor: 'A3.T8',
          digest: '4c3da9ca8f1918e8ea0f',
          rows: [9, 11],
          model: 0,
          metrics: {
            buildRapportF1: 1,
            showEmpathyF1: 2,
            promoteCoordinationF1: 3,
            callOutFairnessF1: 4,
            undermineRequirementsF1: 5,
            discoverPreferenceF1: 6,
            describeNeedF1: 7,
            noNeedF1: 8,
            noIntentionF1: 9,
          },
          figureDigest: 'd882b86a92e18cbd433f',
        },
        {
          anchor: 'S5.T5',
          digest: '14f6446dd4ba1b679db0',
          rows: [2, 5],
          model: 0,
          metrics: { rankingDesire: 1, rankingBelief: 2 },
          transpose: false,
          labels: { 'ChatGPT 0613': 'ChatGPT 0613 (ranking form)', 'GPT-4 0613': 'GPT-4 0613 (ranking form)' },
          figureDigest: 'c8ec5de31997efb1ee18',
        },
        {
          anchor: 'S5.T5',
          digest: '14f6446dd4ba1b679db0',
          rows: [3, 6],
          model: 0,
          metrics: { individualDesire: 1, individualBelief: 2 },
          transpose: false,
          labels: { 'ChatGPT 0613': 'ChatGPT 0613 (individual form)', 'GPT-4 0613': 'GPT-4 0613 (individual form)' },
          figureDigest: 'c8ec5de31997efb1ee18',
        },
      ],
    },
    {
      anchor: 'S3.T4',
      digest: '6b99be4043c54c085b82',
      rows: [4, 7, 10, 13, 16, 19],
      model: 0,
      score: 5,
      figureDigest: 'c74e22c3c3fc71822859',
      names: {
        '4': 'Llama-2-13B-Chat',
        '7': 'Llama-2-70B-Chat',
        '10': 'Claude-v1.3',
        '13': 'Claude-v2.1',
        '16': 'gpt-3.5-turbo-0613',
        '19': 'gpt-4-0613',
      },
      settings: {
        '4': 'Few-shot, four desire and belief examples and seven intention examples, temperature 0.5, top-p 0.9',
        '7': 'Few-shot, four desire and belief examples and seven intention examples, temperature 0.5, top-p 0.9',
        '10': 'Few-shot, four desire and belief examples and seven intention examples, temperature 0.5, top-p 1',
        '13': 'Few-shot, four desire and belief examples and seven intention examples, temperature 0.5, top-p 1',
        '16': 'Few-shot, four desire and belief examples and seven intention examples, temperature 1, top-p 1',
        '19': 'Few-shot, four desire and belief examples and seven intention examples, temperature 1, top-p 1',
      },
      parameterCounts: { '4': 13, '7': 70 },
      metrics: {
        desireExactMatch: 1,
        beliefExactMatch: 2,
        intentionMicroF1: 3,
        intentionMacroF1: 4,
        desireConsistency: 6,
        beliefConsistency: 7,
      },
    },
  ],
};
const paper = publishedArxiv(source);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'f8e37ac08f56b619a6c3aff980a0d4cbc6bd23f1a7c6e25d9deefbca51d96d0f'
    )
      throw Error('The paper changed. Review the model labels, settings and results.');
    const rows = publishedRows(html, source.blocks);
    if (rows.length !== 18) throw Error('Unexpected paper row count');

    // Additional printed values in the cited tables or prose, guarded by the paper hash.
    const extra: Record<number, Record<string, number>> = {
      '0': { intentionConsistency: 0 },
      '1': { intentionConsistency: 0 },
      '12': { intentionConsistency: 0 },
      '2': { intentionConsistency: 0 },
      '3': { intentionConsistency: 0 },
      '13': { intentionConsistency: 0 },
      '4': { intentionConsistency: 0 },
      '5': { intentionConsistency: 0 },
      '14': { intentionConsistency: 0 },
      '6': { intentionConsistency: 0 },
      '7': { intentionConsistency: 0 },
      '15': { intentionConsistency: 0 },
      '10': { intentionConsistency: 0 },
      '8': { intentionConsistency: 0 },
      '16': { intentionConsistency: 0 },
      '11': { intentionConsistency: 0 },
      '9': { intentionConsistency: 0 },
      '17': { intentionConsistency: 0 },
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
