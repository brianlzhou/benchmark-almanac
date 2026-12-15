// DITING evaluates Chinese-to-English web novel translation across six narrative and cultural fidelity dimensions.
// Reads results.csv directly from the official Hugging Face Space repository.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/NextGenWhu/DITING-leaderboard';
const FEED = `${SPACE}/raw/main/results.csv`;

const PARTS: [string, string, string][] = [
  ['Idiom_Translation', 'idiom', 'Idiom translation'],
  ['Lexical_Ambiguity', 'lexicalAmbiguity', 'Lexical ambiguity'],
  ['Terminology_Localization', 'terminology', 'Terminology localization'],
  ['Tense_Consistency', 'tense', 'Tense consistency'],
  ['Zero_Pronoun_Translation', 'zeroPronoun', 'Zero-pronoun translation'],
  ['Cultural_Safety', 'culturalSafety', 'Cultural safety'],
];

const board: Leaderboard = {
  benchmark: 'diting',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space CSV file, permitted for automated reading under Hugging Face robots.txt.',
  parts: Object.fromEntries(PARTS.map(([, key, name]) => [key, { name, group: 'Dimension' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      const name = (r.Model ?? '').trim();
      const score = Number(r.OverAll);
      if (!name || !Number.isFinite(score)) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS) {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = v;
      }
      rows.push({
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`DITING row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
