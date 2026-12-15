import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const url = 'https://conala-corpus.github.io/';
const systems = new Set(['seq2seq annot+mine', 'seq2seq annot']);

// CoNaLa maintains a historical copy of the competition results. Review any new submission before adding it.
const board: Leaderboard = {
  benchmark: 'conala',
  url,
  feed: url,
  terms: 'The CoNaLa organizers publish these aggregate BLEU scores on the project page.',
  headline:
    'CoNaLa reports corpus BLEU on 500 Python test snippets after tokenization. The project page lists two organizer baselines from June 2018.',
  async fetch() {
    const html = await fetchText(url);
    const matches = tables(html).filter(
      ([header]) => header.map((c) => c.text).join('|') === 'Date|Team|Name|Description|BLEU',
    );
    if (
      matches.length !== 1 ||
      matches[0].length !== 3 ||
      !html.includes('500 test examples') ||
      !html.includes('BLEU score after tokenization')
    ) {
      throw new Error('CoNaLa results or evaluation changed');
    }
    const pending = new Set(systems);
    return matches[0].slice(1).map((row) => {
      const [date, team, model, description, score] = row.map((c) => c.text);
      if (
        row.length !== 5 ||
        date !== '6/18/2018' ||
        team !== 'Organizers' ||
        !pending.delete(model) ||
        !description ||
        !/^\d{1,3}\.\d{2}$/.test(score) ||
        Number(score) > 100
      ) {
        throw new Error('Review CoNaLa baseline or score');
      }
      if (model === 'seq2seq annot+mine' ? !description.includes('100k mined') : !description.includes('only')) {
        throw new Error('CoNaLa training data changed');
      }
      return { model, submitter: team, date: '2018-06-18', score: Number(score) };
    });
  },
};
export default board;
