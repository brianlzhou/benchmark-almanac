// ALTA 2012 used all 1,000 NICTA-PIBOSO abstracts (800 training, 200 testing).
// ALTA 2022 Table 1 preserves that evaluation. Its Tables 4–5 use a new split
// drawn only from the original 800 training abstracts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.alta-1.24.pdf';
const protocol = 'https://www.alta.asn.au/events/sharedtask2012/description.html';
const board: Leaderboard = {
  benchmark: 'nicta-piboso', static: 'paper', url: 'https://aclanthology.org/2022.alta-1.24/', feed,
  terms: 'The ALTA shared task organizers publish the task description and results in the ACL Anthology. Their publication terms apply.',
  headline: 'ALTA 2012 ranked systems by micro ROC AUC across six labels on the 200 held-out abstracts. This board expresses AUC as a percentage.',
  stats: { f1: { name: 'F1', unit: '%', better: 'higher' } },
  async fetch() {
    const study = await pdfText(feed);
    const task = text(await fetchText(protocol));
    const results = study.split(/System\s+AUC \(test\)\s+F1\s+/)[1]?.split('Table 1: AUC and F1 for the 2012 test set.');
    if (results?.length !== 2 || !task.includes('800 expert-annotated training abstracts') ||
        !task.includes('200 test abstracts') || !task.includes('multi-label classification')) throw new Error('Changed ALTA task');
    const rows: LeaderboardRow[] = [];
    for (const line of results[0].trim().split(/\n/)) {
      if (line.includes('Benchmarks (Amini et al., 2012)') || line.includes('- Naive')) continue;
      const m = /^\s*(.+?)\s+(0\.\d{2})\s+(0\.\d{2})\s*$/.exec(line);
      if (!m) throw new Error('Changed ALTA 2012 system row');
      const model = m[1].replace(/ \([^()]+, 2012\)$/, '').replace(/^- /, '');
      rows.push({ model: model + ' (ALTA 2012)', score: Number(m[2].slice(2)), metrics: { f1: Number(m[3].slice(2)) },
        setting: 'ALTA 2012, 800 training abstracts and 200 test abstracts' });
    }
    return checked(rows, 9);
  },
};
export default board;
