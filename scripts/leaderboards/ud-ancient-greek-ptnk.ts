// Use the exact Greek PTNK treebank release. The page also contains Hebrew PTNK and older UD tests.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { readScore, resultCells } from '../lib/boards/project-score-columns.ts';

const feed = 'https://ufal.mff.cuni.cz/udpipe/2/models';
const model = 'ancient_greek-ptnk-ud-2.17-251125';
const secondary = {
  words: 'Words', sents: 'Sentences', upos: 'Universal part of speech', ufeats: 'Morphological features',
  allTags: 'All tags', lemma: 'Lemmas', uas: 'Unlabeled attachment score',
  mlas: 'Morphology-aware labeled attachment score', blex: 'Bi-lexical dependency score',
};
const board: Leaderboard = {
  benchmark: 'ud-ancient-greek-ptnk',
  url: feed + '#' + model,
  feed, host: 'UDPipe',
  terms: 'ÚFAL publishes the test scores on its UDPipe 2 page and lists CC BY-NC-SA 4.0 for the models.',
  headline: 'UDPipe reports labeled attachment F1 on the UD 2.17 Ancient Greek PTNK test set with raw text and with gold tokenization.',
  stats: Object.fromEntries(Object.entries(secondary).map(([key, name]) => [key, { name, unit: '%', better: 'higher' }])),
  async fetch() {
    const source = await fetchText(feed);
    const release = source.split('<h2 id="universal_dependencies_217_models">');
    if (release.length !== 2) throw new Error('Expected a single UD 2.17 release');
    const section = release[1].split('<h2')[0];
    if (!section?.includes('The results are F1 scores') || !section.includes('id="' + model + '"'))
      throw new Error('Check UD 2.17 Greek PTNK test version and metric');
    const matrix = tables(section).map(t => t.map(r => r.map(c => c.text)));
    const data = resultCells(matrix, [
      'Model|Mode|Words|Sents|UPOS|XPOS|UFeats|AllTags|Lemma|UAS|LAS|MLAS|BLEX',
    ], 'UD 2.17').filter(r => r[0] === model);
    if (data.map(r => r[1]).sort().join('|') !== 'Gold tokenization|Raw text')
      throw new Error('Check Greek PTNK input modes');
    return checkedRows(data.map(r => {
      const setting = r[1];
      // XPOS is absent in both rows. The supplied-boundary run has no tokenizer scores.
      if (r.length !== 13 || r[5] !== '—' || (setting === 'Gold tokenization' && (r[2] !== '—' || r[3] !== '—')))
        throw new Error('Greek PTNK metrics changed');
      const metrics: Record<string, number> = {
        upos: readScore(r[4]), ufeats: readScore(r[6]), allTags: readScore(r[7]), lemma: readScore(r[8]),
        uas: readScore(r[9]), mlas: readScore(r[11]), blex: readScore(r[12]),
      };
      if (setting === 'Raw text') Object.assign(metrics, { words: readScore(r[2]), sents: readScore(r[3]) });
      return { model, setting, score: readScore(r[10]), metrics };
    }), 2, 'Greek PTNK');
  },
};
export default board;
