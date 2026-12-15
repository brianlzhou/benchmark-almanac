// Release 1 tests the complete pipeline. Table 3 independently ranks each column.
// Table 7, unlike the other Table 3 columns, breaks down those exact end-to-end runs.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10529825/';
const dimensions = ['Event', 'Action', 'Temporality', 'Certainty', 'Actor', 'Negation'];
const metrics = dimensions.flatMap(label => ['micro', 'macro'].map(avg => ({
  key: avg + label, name: label + ' ' + avg + ' F1',
})));
// Table 6 identifies the techniques by team. Polimi submitted a pipeline and a
// separate end-to-end model. The description does not identify which produced its best score.
const methods: Record<string, [string, string, string?]> = {
  TTINagoya: ['TTINagoya', 'multi-turn QA', 'Ensemble of span classification and multi-turn question answering'],
  HIT: ['HIT', 'sequence-to-events', 'Hybrid encoder with parallel event and attribute decoders'],
  NaCTeM: ['NaCTeM', 'packed-levitated', 'ClinicalBERT with multi-task training across datasets and packed-levitated markers'],
  Polimi: ['Politecnico di Milano', 'In another setup'],
  Wisc: ['Wisc', 'ClinicalBERT + CRF', 'ClinicalBERT and CRF extraction with separate ClinicalBERT event and context classifiers'],
  Emory: ['Emory University', 'dictionary-based', 'BERT tagging and dictionary matching with separate classifiers for event and context labels'],
  TMU: ['Taipei Medical University', 'RxNorm', 'RxNorm and BlueBERT tagging with ClinicalBERT and BlueBERT event voting'],
  Szeged: ['University of Szeged', 'adversarial examples', 'BERT-large and CRF tagging with adversarial training and local context focus'],
  IDSIA: ['IDSIA', 'section header', 'BioBERT and BioClinicalBERT with section headers and multi-label context prediction'],
  NCUEE: ['NCUEE', 'handcrafted rules', 'BioClinicalBERT tagging with rule-based selection of BioClinicalBERT classifiers'],
};
const board: Leaderboard = {
  benchmark: 'n2c2-2022-contextualized-medication-event-extraction', static: 'paper', url: feed + '#T12', feed,
  terms: 'The 2022 n2c2 organizers published the shared-task report on PubMed Central. The article copyright and PMC terms apply.',
  headline: 'End-to-end lenient combined F1 requires a matching medication change event and all five context labels.',
  stats: Object.fromEntries(metrics.map(m => [m.key, { name: m.name, unit: 'score', better: 'higher' }])),
  async fetch() {
    const body = await fetchText(feed);
    const [release, task, measure, ...ranked] = pmcTable(body, 'T12', 13, 10);
    const [technique, ...teams] = pmcTable(body, 'T15', 11, 2);
    if (technique.join('|') !== 'Team|Technique') throw new Error('Missing n2c2 end-to-end methods');
    const [labels, headers, ...detail] = pmcTable(body, 'T16', 12, 13);
    if (release[5] !== 'Release 1' || task[5] !== 'End-to-end' || measure[5] !== 'Lenient combined F1' ||
        dimensions.some((label, i) => labels[1 + 2 * i] !== label) ||
        headers.slice(1).join('|') !== Array(6).fill('Lenient micro F1|Lenient macro F1').join('|')) {
      throw new Error('Unexpected n2c2 end-to-end columns');
    }
    return checked(ranked.map((r, i) => {
      const hit = /^(0\.\d+) \(([^)]+)\)$/.exec(r[5]);
      if (!hit || Number(r[0]) !== i + 1 || hit[2] !== detail[i][0]) throw new Error('Mismatch between n2c2 Tables 3 and 7');
      const [team, phrase, setting] = methods[hit[2]] ?? [];
      if (team !== teams[i][0] || !teams[i][1].includes(phrase)) throw new Error('Unexpected end-to-end pipeline');
      return {
        model: hit[2] + ' (n2c2 2022 Track 1)', submitter: team, setting, score: fraction(hit[1]),
        metrics: Object.fromEntries(metrics.map((m, j) => [m.key, fraction(detail[i][j + 1])])),
      };
    }), 10);
  },
};
export default board;
