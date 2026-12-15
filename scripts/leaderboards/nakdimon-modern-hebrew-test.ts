// Table 5 prints the new test set beside an older test set. DEC is a
// published document-level measure. No cross-metric mean is reported.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://aclanthology.org/2022.findings-naacl.75.pdf';
const fields = ['character', 'word', 'vocalization', 'oovWord', 'oovVocalization'];
const systems = new Map([['SNOPI', 'Snopi'], ['MORFIX', 'Morfix'], ['DICTA', 'Dicta'],
  ['NAKDIMON0', 'Nakdimon0'], ['NAKDIMON', 'Nakdimon']]);

export function nakdimonRows(text: string): LeaderboardRow[] {
  const blocks = text.split(/Dicta\s+[–-]\s+reported\s*\/\s*reproduced\s+New test set\s+\(§2\.3\)/);
  if (blocks.length !== 2) throw new Error('Nakdimon test set headings changed');
  const sections = blocks[1].split(/Table 5:\s+Document-level macro % accuracy on the test set from Shmidman/);
  if (sections.length !== 2 || !/OOV\s+System\s+DEC\s+CHA\s+WOR\s+VOC\s+DEC\s+CHA\s+WOR\s+VOC\s+WOR\s+VOC/.test(sections[0]))
    throw new Error('Nakdimon accuracy columns changed');
  const lines = sections[0].split(/\r?\n/);
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const model = systems.get(line.split(/\s+(?=\d+\.)/)[0].replace(/\s/g, ''));
    if (!model) continue;
    const cells = line.trim().replace(/^[A-Z\s]+0?\s+/, '').split(/\s+/);
    const width = model === 'Nakdimon' ? 6 : model === 'Nakdimon0' ? 10 : 14;
    if (seen.has(model) || cells.length !== width ||
        cells.some((cell, i) => width === 14 && (i === 2 || i === 5) ? cell !== '/' :
          !/^\d+\.\d{2}$/.test(cell) || Number(cell) > 100)) {
      throw new Error('Nakdimon entry changed for ' + model);
    }
    seen.add(model);
    const [score, ...metrics] = cells.slice(-6).map(Number);
    rows.push({ model, score, trials: 1, metrics: Object.fromEntries(fields.map((key, i) => [key, metrics[i]])) });
  }
  if (rows.length !== systems.size) throw new Error('Nakdimon Table 5 incomplete');
  return rows;
}

const board: Leaderboard = {
  benchmark: 'nakdimon-modern-hebrew-test',
  static: 'paper',
  url: 'https://aclanthology.org/2022.findings-naacl.75/',
  feed,
  terms: 'ACL Anthology publishes the article under CC BY 4.0. https://creativecommons.org/licenses/by/4.0/',
  headline: 'Decision accuracy averaged over documents in the new test set. Table 5 also reports accuracy on out-of-vocabulary words.',
  stats: {
    "character": {
      "name": "Character accuracy",
      "unit": "%",
      "better": "higher"
    },
    "word": {
      "name": "Word accuracy",
      "unit": "%",
      "better": "higher"
    },
    "vocalization": {
      "name": "Vocalization accuracy",
      "unit": "%",
      "better": "higher"
    },
    "oovWord": {
      "name": "Out-of-vocabulary word accuracy",
      "unit": "%",
      "better": "higher"
    },
    "oovVocalization": {
      "name": "Out-of-vocabulary vocalization accuracy",
      "unit": "%",
      "better": "higher"
    }
  },
  async fetch() { return nakdimonRows(await pdfText(feed)); },
};
export default board;
