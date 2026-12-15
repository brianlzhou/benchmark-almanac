import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables, text } from '../lib/html.ts';
import { fetchText, key } from '../lib/util.ts';

// The ALL tab is the source of the ranking. The individual tabs and the
// paper sometimes disagree with it. Keep the ALL table intact.
const feed = 'https://emo-box.github.io/leaderboard1.html';
const names = {
  aesdd: 'AESDD',
  ased: 'ASED',
  asvpEsd: 'ASVP-ESD',
  cafe: 'CaFE',
  casia: 'CASIA',
  cremaD: 'CREMA-D',
  emns: 'EMNS',
  emodb: 'EmoDB',
  emovDb: 'EmoV-DB',
  emovo: 'EMOVO',
  emozionalmente: 'Emozionalmente',
  enterface: 'eNTERFACE',
  esd: 'ESD',
  iemocap: 'IEMOCAP',
  jlCorpus: 'JL-Corpus',
  m3ed: 'M3ED',
  mead: 'MEAD',
  meld: 'MELD',
  mer2023: 'MER2023',
  mesd: 'MESD',
  mspPodcast: 'MSP-Podcast',
  oreau: 'Oreau',
  pavoque: 'PAVOQUE',
  polish: 'Polish',
  ravdess: 'RAVDESS',
  resd: 'RESD',
  savee: 'SAVEE',
  shemo: 'ShEMO',
  subesco: 'SUBESCO',
  tess: 'TESS',
  turevDb: 'TurEV-DB',
  urdu: 'URDU',
};
const known = [
  'Whisper large v3', 'WavLM large', 'HuBERT large', 'data2vec 2.0 large', 'HuBERT base',
  'WavLM base', 'data2vec 2.0 base', 'wav2vec 2.0 base', 'data2vec large', 'data2vec base',
];
function requireBoard(ok: unknown): asserts ok {
  if (!ok) throw new Error('Review the EmoBox intra-corpus results and ranking method');
}

const board: Leaderboard = {
  benchmark: 'emobox-intra-corpus',
  url: feed,
  feed,
  terms: 'EmoBox publishes weighted accuracy for each model and corpus on its public leaderboard.',
  headline: 'The ALL tab ranks models by the mean of 32 weighted accuracies. The site shows the ranks and the individual percentages. The Almanac calculates the mean with the same formula.',
  aliases: { 'Whisper large v3': 'whisper-large-v3' },
  parts: Object.fromEntries(Object.entries(names).map(([k, name]) => [k, { name, group: 'Corpus' }])),
  async fetch() {
    const page = await fetchText(feed);
    const method = page.match(/function calculateAverage\(row\)[\s\S]*?(?=\/\/ Update rank)/g);
    requireBoard(method?.length === 1 && createHash('sha256').update(method[0].trim().replace(/\s+/g, ' ')).digest('hex')
      === 'e3efe959786594eb939433957dac60c68a55fdd9b8c6d47b1203db2871da36b1');
    requireBoard(text(page).includes('The models are ranked by the Mean Weighted Average Accuracy (WA %).'));
    requireBoard(/const tableIds = \['all',/.test(page) && page.includes('tableIds.forEach(sortTable)'));
    const selected = page.match(/<table\b[^>]*\bid="all_table"[^>]*>[\s\S]*?<\/table>/gi);
    requireBoard(selected?.length === 1);
    const [head, ...body] = tables(selected[0])[0].map(row => row.map(c => c.text));
    const cols = Object.keys(names);
    requireBoard(head.join('|') === ['Rank', 'Model', ...Object.values(names)].join('|'));
    const missing = new Set(known);
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const cells of body) {
      const [, model, ...scores] = cells;
      const label = key(model);
      requireBoard(label && !seen.has(label) && scores.length === cols.length);
      seen.add(label);
      missing.delete(model);
      const metrics: Record<string, number> = {};
      let sum = 0;
      for (const [i, cell] of scores.entries()) {
        requireBoard(/^(?:0|[1-9]\d?|100)(?:\.\d{1,2})?$/.test(cell));
        const value = Number(cell);
        requireBoard(value <= 100);
        metrics[cols[i]] = value;
        sum += Math.round(value * 100);
      }
      rows.push({ model, score: sum / (100 * cols.length), metrics });
    }
    requireBoard(!missing.size);
    return rows;
  },
};
export default board;
