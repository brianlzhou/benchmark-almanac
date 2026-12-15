// The authors keep their multi-reference test leaderboard in the README.
// Table 8 of the original paper predates the BLEURT column and later runs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/google-research-datasets/ToTTo/HEAD/README.md';
const parts = ['overlapBleu', 'overlapParent', 'overlapBleurt', 'nonoverlapBleu', 'nonoverlapParent', 'nonoverlapBleurt'];
const measures = ['bleu', 'parent', 'bleurt', ...parts];
const original = new Map([
  ['BERT-to-BERT (Wiki+Books)', 'BERT-to-BERT (Books+Wiki)'],
  ['BERT-to-BERT (Books)', 'BERT-to-BERT (Books)'],
  ['Pointer Generator', 'Pointer-Generator'],
  ['Content Planner', 'Puduppully et al. (2019)'],
]);
const board: Leaderboard = {
  benchmark: 'totto', feed, url: 'https://github.com/google-research-datasets/ToTTo#leaderboard',
  terms: 'The authors publish official test results in the ToTTo repository. See Table 8 of https://aclanthology.org/2020.emnlp-main.89/ for the original systems.',
  headline: 'Overall multi-reference test BLEU. The authors also report PARENT and BLEURT across both subsets. A Wiki flag of 1 means the system used auxiliary Wikipedia data.',
  parts: Object.fromEntries(parts.map((key, i) => [key, {
    name: (i < 3 ? 'Overlap' : 'Nonoverlap') + ' ' + ['BLEU', 'PARENT', 'BLEURT'][i % 3],
    group: i < 3 ? 'Overlap subset' : 'Nonoverlap subset', unit: 'score', better: 'higher',
  }])),
  stats: {
    parent: { name: 'Overall PARENT', unit: 'score', better: 'higher' },
    bleurt: { name: 'Overall BLEURT', unit: 'score', better: 'higher' },
    usesWiki: { name: 'Wiki flag', unit: 'count', note: '1 for auxiliary Wikipedia training data, 0 otherwise.' },
  },
  async fetch() {
    const html = await fetchText(feed);
    const selected = tables(html).filter(t => t[1]?.[2]?.text === 'Uses Wiki');
    const t = selected[0];
    if (selected.length !== 1 || t[0].slice(3).map(c => c.text).join('|') !== 'Overall|Overlap Subset|Non-Overlap Subset' ||
        t[1].map(c => c.text).join('|') !== 'Model|Link|Uses Wiki|BLEU|PARENT|BLEURT|BLEU|PARENT|BLEURT|BLEU|PARENT|BLEURT') {
      throw new Error('ToTTo: test leaderboard headers changed');
    }
    const rows: LeaderboardRow[] = [];
    const missing = new Set(original.keys());
    for (const r of t.slice(2)) {
      if (r.length !== 12 || !['yes', 'no'].includes(r[2].text)) throw new Error('ToTTo: incomplete result');
      const name = r[0].text;
      if (name === 'Content Planner' && !r[1].text.includes('Puduppully')) throw new Error('ToTTo: changed content planner');
      missing.delete(name);
      const model = original.get(name) ?? name;
      const values = r.slice(3).map((c, i) => {
        // Leading decimal points and negative values are valid for BLEURT.
        const n = Number(c.text);
        if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(c.text) || !Number.isFinite(n) || (i % 3 !== 2 && (n < 0 || n > 100))) {
          throw new Error('ToTTo: invalid test metric');
        }
        return n;
      });
      const metrics = Object.fromEntries(measures.slice(1).map((key, i) => [key, values[i + 1]]));
      metrics.usesWiki = Number(r[2].text === 'yes');
      const link = r[1].html.match(/href="(https:\/\/[^"]+)"/)?.[1];
      rows.push({ model, score: values[0], metrics, link });
    }
    if (missing.size) throw new Error('ToTTo: missing paper baseline');
    return checked(rows, 15);
  },
};
export default board;
