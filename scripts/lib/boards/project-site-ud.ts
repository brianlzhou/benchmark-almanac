// Each name contains both the UD release and the trained model's version.
// Some treebanks have the same name on five different test editions.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { tables } from '../html.ts';
import { fields, value } from './project-site-tables.ts';

export const udStats: NonNullable<Leaderboard['stats']> = Object.fromEntries(Object.entries({
  words: 'Words', sents: 'Sentences', upos: 'Universal part of speech', xpos: 'Language-specific part of speech',
  ufeats: 'Morphological features', allTags: 'All tags', lemma: 'Lemmas', uas: 'Unlabeled attachment score',
  mlas: 'Morphology-aware labeled attachment score', blex: 'Bi-lexical dependency score',
}).map(([key, name]) => [key, { name, unit: '%', better: 'higher' }]));

export function udpipe(html: string, model: string): LeaderboardRow[] {
  const header = 'Model|Mode|Words|Sents|UPOS|XPOS|UFeats|AllTags|Lemma|UAS|LAS|MLAS|BLEX';
  const results = tables(html).filter((t) => t[0]?.map((c) => c.text).join('|') === header)
    .flatMap((t) => t.filter((r) => r[0]?.text === model));
  if (results.length !== 2 || results.map((r) => r[1].text).sort().join('|') !== 'Gold tokenization|Raw text')
    throw new Error('Check UDPipe edition and input modes for ' + model);
  return results.map((r) => ({
    model, setting: r[1].text, score: value(r[10].text),
    metrics: fields(Object.keys(udStats), [...r.slice(2, 10), ...r.slice(11)]),
  }));
}
