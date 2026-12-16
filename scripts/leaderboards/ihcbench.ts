import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// Table 39 orders the models by the mean of the parts. Tables 7–10 group them by model family.
// The reader checks every model name again when joining each supplement.
const detailRows = [6, 17, 9, 11, 18, 10, 19, 7, 15, 14, 25, 8, 20, 26, 23, 13, 28, 27, 21, 24];
const read = 'IHCBench-Read';
const scoring = 'IHCBench-Score';
const knowledge = 'IHCBench-Know';
const error = { group: scoring, better: 'lower' as const, unit: 'score' };

export default publishedArxiv({
  benchmark: 'ihcbench',
  paper: '2612.23946',
  terms: 'IHCBench, arXiv 2612.23946, Appendix E.1 and Tables 7–10 and 39. These are published aggregate results for the main evaluation.',
  headline: 'Table 39 reports the mean of Read, Score and Know. Each part averages its accuracy measures. The authors exclude the five error measures.',
  parts: {
    read, scoring, knowledge,
    paired: { name: 'HPA paired questions', group: read },
    cancer: { name: 'HPA cancer tissue location', group: read },
    normal: { name: 'HPA normal tissue location', group: read },
    location: { name: 'Restained sections, location and cell type', group: read },
    deepCells: { name: 'Four circled cells, DeepLIIF', group: read },
    lynCells: { name: 'Four circled cells, LyNSeC', group: read },
    restainedCells: { name: 'Four circled cells, restained sections', group: read },
    pathereaCells: { name: 'Positive tumour cells, Patherea', group: read },
    igniteCells: { name: 'Positive tumour cells, IGNITE', group: read },
    tps: { name: 'Tumour proportion score, IGNITE', group: scoring },
    decline: { name: 'Declining to score, IGNITE', group: scoring },
    assessPdl: { name: 'Assessability, PD-L1', group: scoring },
    assessKi: { name: 'Assessability, Ki-67', group: scoring },
    countPatherea: { name: 'Counts, Patherea', group: scoring },
    countIgnite: { name: 'Counts, IGNITE', group: scoring },
    rankIgnite: { name: 'Four-field ranking, IGNITE', group: scoring },
    rankDeep: { name: 'Four-field ranking, DeepLIIF', group: scoring },
    rankBc: { name: 'Six-field ranking, BCData', group: scoring },
    rankPatherea: { name: 'Six-field ranking, Patherea', group: scoring },
    erError: { ...error, name: 'ER mean absolute error (percentage points)' },
    prError: { ...error, name: 'PR mean absolute error (percentage points)' },
    kiError: { ...error, name: 'Ki-67 mean absolute error (percentage points)' },
    erHError: { ...error, name: 'ER H-score mean absolute error (points)' },
    prHError: { ...error, name: 'PR H-score mean absolute error (points)' },
    her2: { name: 'HER2 score', group: scoring },
    rankEr: { name: 'Six-field ranking, ER', group: scoring },
    rankPr: { name: 'Six-field ranking, PR', group: scoring },
    rankKi: { name: 'Six-field ranking, Ki-67', group: scoring },
    pairs: { name: 'Consistency pairs', group: knowledge },
    noneTie: { name: 'No match or tie', group: knowledge },
    pitfall: { name: 'Pitfalls', group: knowledge },
    choice: { name: 'Panel choice', group: knowledge },
    rules: { name: 'Paired rule questions', group: knowledge },
    reading: { name: 'Panel reading', group: knowledge },
    chain: { name: 'Two-step reasoning', group: knowledge },
    profile: { name: 'Six-marker profiles', group: knowledge },
    marker: { name: 'One marker, six tumours', group: knowledge },
    cases: { name: 'Cases on scoring rules', group: knowledge },
  },
  blocks: [{
    anchor: 'A5.T39', digest: '70ba6803cf464936f264', figureDigest: '827ab2d1dea85a1ac06b',
    rows: Array.from({ length: 20 }, (_, i) => i + 2), // skip the header and the simple reference
    model: 0, score: 4,
    metrics: { read: 1, scoring: 2, knowledge: 3 },
    supplements: [
      {
        anchor: 'A3.T7', digest: '3de7ab38909c13afad34', figureDigest: '14cffc05108df6edf07b',
        rows: detailRows, model: 0,
        metrics: { paired: 1, cancer: 2, normal: 3, location: 4, deepCells: 5, lynCells: 6, restainedCells: 7, pathereaCells: 8, igniteCells: 9 },
      },
      {
        anchor: 'A3.T8', digest: '0547e20dd23ff856deb3', figureDigest: '146003435da63a9c350c',
        rows: detailRows, model: 0,
        metrics: { tps: 1, decline: 2, assessPdl: 3, assessKi: 4, countPatherea: 5, countIgnite: 6, rankIgnite: 7, rankDeep: 8, rankBc: 9, rankPatherea: 10 },
      },
      {
        anchor: 'A3.T9', digest: '47f3eae4dd3f4bfff34a', figureDigest: '3613a85dc72d209da48e',
        rows: detailRows, model: 0,
        metrics: { erError: 1, prError: 2, kiError: 3, erHError: 4, prHError: 5, her2: 6, rankEr: 7, rankPr: 8, rankKi: 9 },
      },
      {
        anchor: 'A3.T10', digest: '34e30993f948a07f1caa', figureDigest: 'e122befdc1a479bd159d',
        rows: detailRows, model: 0,
        metrics: { pairs: 1, noneTie: 2, pitfall: 3, choice: 4, rules: 5, reading: 6, chain: 7, profile: 8, marker: 9, cases: 10 },
      },
    ],
  }],
});
