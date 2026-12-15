import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';
import type { Leaderboard } from './types.ts';

// The published tables use vector paths for numerals. Verify their PDF before reading the transcription.
const feed = 'https://aclanthology.org/2025.cl-4.6.pdf';
const sha256 = '51b455a11b53cc8c5a55fb57b2e0984583ae2e004b066543d3c5c099f22aa84b';
const parts = {
  anaphor: { name: 'Anaphor agreement', group: 'Grammar' },
  binding: { name: 'Binding (Principle A)', group: 'Grammar' },
  argument: { name: 'Argument structure', group: 'Grammar' },
  complementive: { name: 'Complementive', group: 'Grammar' },
  passive: { name: 'Passive', group: 'Grammar' },
  infinitival: { name: 'Infinitival argument clause', group: 'Grammar' },
  finite: { name: 'Finite argument clause', group: 'Grammar' },
  auxiliaries: { name: 'Auxiliaries', group: 'Grammar' },
  adverbial: { name: 'Adverbial modification', group: 'Grammar' },
  verbSecond: { name: 'Verb second', group: 'Grammar' },
  whMovement: { name: 'Wh-movement', group: 'Grammar' },
  whRestrictions: { name: 'Wh-movement restrictions', group: 'Grammar' },
  relativization: { name: 'Relativization', group: 'Grammar' },
  topicalization: { name: 'Topicalization', group: 'Grammar' },
  parasiticGaps: { name: 'Parasitic gaps', group: 'Grammar' },
  rWords: { name: 'R-words', group: 'Grammar' },
  nominalization: { name: 'Nominalization', group: 'Grammar' },
  determiners: { name: 'Determiners', group: 'Grammar' },
  quantifiers: { name: 'Quantifiers', group: 'Grammar' },
  adpositional: { name: 'Adpositional phrases', group: 'Grammar' },
  crossing: { name: 'Crossing dependencies', group: 'Grammar' },
  extraposition: { name: 'Extraposition', group: 'Grammar' },
};
const keys = Object.keys(parts);
// Table 2 lists model sizes in parameters. The 5-gram baseline is a separate model.
const models: [string, number | null][] = [
  ["GPT-2 small GroNLP", 0.124],
  ["GPT-2 large Dutch (yhavinga)", 0.774],
  ["LLaMA 13B (Dutch fine-tune)", 13],
  ["LLaMA 13B chat (Dutch fine-tune)", 13],
  ["GEITje 7B", 7],
  ["GEITje 7B chat", 7],
  ["GEITje ultra DPO", 7],
  ["BERTje", 0.109],
  ["RobBERT (117M)", 0.117],
  ["RobBERT 2023 large", 0.355],
  ["XLM-RoBERTa base", 0.279],
  ["BLiMP-NL Dutch 5-gram (Kneser-Ney)", null],
];
const settings = ["Whole sentence probability", "Syntactic log-odds ratio", "Critical word probability"];
// Tables 3, 6 and 7. Each tuple gives method, model, reported average, interval and the 22 phenomena, as percentages.
// The final appendix column gives a mean across models. The Table 3 baseline follows that mean.
const results: [number, number, number, number | null, number | null, number[]][] = [
  [0, 0, 82, 81, 83, [88, 97, 84, 80, 71, 83, 90, 95, 96, 94, 62, 72, 61, 86, 59, 99, 89, 87, 83, 100, 93, 96]],
  [0, 1, 92, 91, 92, [92, 96, 92, 94, 91, 93, 80, 100, 100, 100, 88, 87, 82, 92, 80, 100, 96, 98, 95, 100, 100, 99]],
  [0, 2, 86, 85, 87, [77, 88, 88, 82, 81, 84, 83, 96, 96, 100, 84, 80, 93, 91, 64, 98, 95, 85, 66, 98, 100, 98]],
  [0, 3, 77, 76, 77, [39, 50, 82, 76, 70, 70, 74, 94, 92, 91, 74, 66, 91, 82, 53, 97, 94, 74, 76, 96, 98, 87]],
  [0, 4, 91, 90, 91, [86, 88, 93, 89, 82, 92, 87, 100, 99, 100, 88, 87, 96, 87, 66, 100, 94, 98, 97, 100, 100, 99]],
  [0, 5, 90, 90, 91, [84, 94, 93, 89, 83, 92, 84, 100, 100, 100, 88, 87, 96, 84, 72, 100, 95, 100, 70, 100, 100, 99]],
  [0, 6, 91, 90, 92, [84, 81, 93, 93, 84, 93, 82, 100, 99, 100, 90, 90, 95, 87, 68, 100, 97, 95, 92, 100, 100, 99]],
  [0, 7, 92, 92, 93, [92, 97, 94, 92, 93, 95, 83, 97, 99, 99, 84, 84, 94, 96, 87, 98, 91, 96, 86, 100, 100, 98]],
  [0, 8, 90, 90, 91, [93, 95, 91, 93, 90, 92, 77, 93, 99, 100, 88, 90, 95, 99, 76, 91, 94, 93, 92, 100, 100, 97]],
  [0, 9, 89, 88, 90, [98, 100, 89, 91, 91, 85, 83, 87, 99, 99, 80, 88, 93, 94, 79, 96, 96, 88, 89, 100, 100, 93]],
  [0, 10, 83, 82, 83, [86, 94, 85, 81, 89, 74, 69, 86, 97, 89, 70, 85, 92, 91, 71, 97, 87, 82, 82, 99, 92, 89]],
  [0, 11, 71, 70, 72, [71, 89, 59, 78, 85, 69, 88, 77, 86, 59, 55, 70, 61, 67, 49, 97, 95, 69, 77, 95, 42, 66]],
  [1, 0, 82, null, null, [87, 97, 81, 81, 73, 84, 90, 95, 96, 94, 61, 68, 56, 77, 79, 99, 89, 85, 78, 100, 93, 96]],
  [1, 1, 91, null, null, [93, 97, 91, 94, 89, 93, 81, 100, 100, 100, 87, 80, 74, 91, 86, 100, 96, 98, 83, 100, 100, 99]],
  [1, 2, 80, null, null, [61, 68, 76, 78, 75, 78, 76, 96, 96, 100, 79, 74, 79, 81, 61, 84, 96, 80, 52, 98, 100, 98]],
  [1, 3, 73, null, null, [34, 48, 81, 74, 64, 66, 71, 94, 92, 91, 70, 62, 82, 72, 51, 90, 94, 69, 80, 96, 98, 87]],
  [1, 4, 86, null, null, [77, 70, 87, 88, 78, 91, 85, 99, 99, 100, 84, 82, 80, 73, 60, 100, 93, 99, 76, 100, 100, 99]],
  [1, 5, 87, null, null, [84, 90, 87, 85, 79, 90, 84, 100, 100, 100, 85, 84, 83, 70, 65, 100, 95, 100, 70, 100, 100, 99]],
  [1, 6, 87, null, null, [73, 67, 89, 88, 81, 91, 81, 100, 98, 100, 87, 87, 85, 75, 61, 99, 97, 96, 71, 100, 100, 99]],
  [2, 0, 82, null, null, [100, 100, 86, 80, 68, 88, 90, 96, 95, 98, 70, 61, 70, 65, 66, 98, 70, 94, 82, 100, 92, 96]],
  [2, 1, 92, null, null, [100, 97, 95, 96, 76, 95, 93, 98, 98, 100, 89, 81, 81, 86, 92, 100, 91, 98, 78, 100, 100, 99]],
  [2, 2, 88, null, null, [100, 100, 90, 91, 78, 87, 90, 97, 95, 100, 83, 78, 74, 71, 86, 100, 86, 94, 74, 99, 100, 97]],
  [2, 3, 82, null, null, [81, 67, 84, 88, 72, 78, 82, 94, 89, 97, 73, 73, 75, 70, 88, 100, 90, 81, 88, 97, 100, 87]],
  [2, 4, 91, null, null, [100, 100, 96, 95, 79, 94, 91, 99, 95, 100, 87, 77, 81, 90, 88, 100, 91, 96, 76, 100, 100, 98]],
  [2, 5, 91, null, null, [100, 98, 96, 96, 78, 96, 89, 99, 94, 100, 88, 78, 81, 81, 91, 100, 88, 98, 79, 100, 100, 98]],
  [2, 6, 91, null, null, [100, 100, 94, 96, 80, 92, 86, 99, 92, 100, 90, 79, 80, 83, 87, 100, 93, 93, 76, 100, 99, 99]],
];
const board: Leaderboard = {
  benchmark: 'blimp-nl',
  url: feed + '#page=17',
  feed,
  static: 'paper',
  terms: 'Suijkerbuijk et al. report these results in Tables 3, 6 and 7 of the BLiMP-NL paper (Computational Linguistics 2025, CC BY-NC-ND 4.0).',
  headline: 'Accuracy measures how often a model prefers the grammatical sentence in a Dutch pair. The paper reports 95% Wilson intervals for whole sentences.',
  parts,
  async fetch() {
    const data = await fetchBytes(feed, {}, 1);
    if (createHash('sha256').update(new Uint8Array(data)).digest('hex') !== sha256)
      throw new Error('BLiMP-NL paper changed. Recheck Tables 2, 3, 6 and 7.');
    return results.map(([method, column, score, low, high, cells]) => {
      const [model, params] = models[column];
      if (cells.length !== keys.length || cells.some(v => v < 0 || v > 100) || score < 0 || score > 100)
        throw new Error('Invalid BLiMP-NL accuracy');
      return {
        model, score, setting: settings[method],
        ...(params === null ? {} : { params }),
        ...(low === null || high === null ? {} : { low, high }),
        metrics: Object.fromEntries(keys.map((k, i) => [k, cells[i]])),
      };
    });
  },
};
export default board;
