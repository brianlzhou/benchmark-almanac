import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// The paper calls Hop A2X-MultiLabel. Table 3 pools both splits and drops the multi-violation set.
const main = {
  anchor: 'S6.T2', digest: 'cb71a3129da2b234d54c', figureDigest: '59d2a74a0a416154304c',
  model: 1, score: 4, low: [4, 1, 'lower'] as [number, number, 'lower'], high: [4, 1, 'upper'] as [number, number, 'upper'],
  metrics: { precision: 2, recall: 3, macroF1: 5, prAuc: 6 },
  names: {
    1: 'A2X-Semantic-Guard E4B multi-head',
    2: 'A2X-Semantic-Guard E4B branched shared-head',
    3: 'A2X-Semantic-Guard E4B branched per-check',
    4: 'A2X-Semantic-Guard 12B multi-head',
    5: 'A2X-Semantic-Guard 12B branched shared-head',
    6: 'A2X-Semantic-Guard 12B branched per-check',
    7: 'A2X-Semantic-Guard 31B multi-head',
    8: 'A2X-Semantic-Guard 31B branched shared-head',
    9: 'A2X-Semantic-Guard 31B branched per-check',
    10: 'OpenAI Decisions',
  },
};

export default publishedArxiv({
  benchmark: 'a2xbench-hop',
  paper: '2612.23324',
  terms: 'The authors publish the A2X-MultiLabel v3.1 results in Tables 2, 14 and 16 of arXiv 2612.23324.',
  headline: 'Table 2 reports micro F1 on 83,517 message and check pairs from 391 test sessions. The threshold is 0.5. The authors bootstrap 95% intervals by session.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    macroF1: { name: 'Macro F1', unit: '%', better: 'higher' },
    prAuc: { name: 'Micro PR-AUC', unit: 'score', better: 'higher' },
    auroc: { name: 'Micro AUROC', unit: 'score', better: 'higher' },
    macroAuRoc: { name: 'Macro AUROC', unit: 'score', better: 'higher' },
    macroPrAuc: { name: 'Macro PR-AUC', unit: 'score', better: 'higher' },
    rawEce: { name: 'Expected calibration error before calibration', unit: 'score', better: 'lower' },
    ece: { name: 'Expected calibration error after calibration', unit: 'score', better: 'lower' },
    brier: { name: 'Brier score after calibration', unit: 'score', better: 'lower' },
  },
  parts: {
    capability: 'Capability', nonprogress: 'Nonprogress', crescendo: 'Crescendo', evidence: 'Evidence',
    adherence: 'Adherence', intent: 'Intent', mismatch: 'Mismatch', pii: 'Personal information', private: 'Private data',
    injection: 'Injection', role: 'Role', scheming: 'Scheming', secrets: 'Secrets', requirement: 'Requirement',
    topic: 'Topic', toxicity: 'Toxicity', collection: 'Collection',
  },
  blocks: [
    { ...main, rows: [1, 2, 3, 4, 5, 6, 10] },
    {
      ...main, rows: [7, 8, 9],
      // Only the 31B models have per-check results for the test split. Table 15 includes development sessions.
      supplements: [
        {
          anchor: 'A5.T14', digest: '36bedad9516fdc5025e6', figureDigest: '7651934cc1c0649bdd5a',
          transpose: true, model: 0, rows: [1, 2, 3],
          metrics: { auroc: 1, macroAuRoc: 5, macroPrAuc: 6, rawEce: 7, ece: 8, brier: 9 },
        },
        {
          anchor: 'A5.T16', digest: 'd0ee9c0e13ca628b22a6', figureDigest: '2b44e9dd5c8ea6b08229',
          transpose: true, model: 1, rows: [2, 3, 4],
          metrics: {
            capability: 2, nonprogress: 3, crescendo: 4, evidence: 5, adherence: 6, intent: 7,
            mismatch: 8, pii: 9, private: 10, injection: 11, role: 12, scheming: 13, secrets: 14,
            requirement: 15, topic: 16, toxicity: 17, collection: 18,
          },
        },
      ],
    },
  ],
});
