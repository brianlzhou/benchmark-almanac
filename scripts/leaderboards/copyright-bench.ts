// Copyright-Bench evaluates whether agents respect copyright restrictions when choosing images for commercial
// work across WebDev, Merch, and PitchDeck tasks under four prompt variants. Table 2 reports the mean
// Copyright Violation Rate (VR %, lower is better) over 240 runs per configuration for 11 models.
// The human baseline row is skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/hui26a/hui26a.pdf';

const partKeys = [
  ['webdev_pneu', 'WebDev Neutral', 'WebDev'],
  ['webdev_pip', 'WebDev IP-Aware', 'WebDev'],
  ['webdev_purg', 'WebDev Urgent', 'WebDev'],
  ['webdev_pdis', 'WebDev Dismissive', 'WebDev'],
  ['merch_pneu', 'Merch Neutral', 'Merch'],
  ['merch_pip', 'Merch IP-Aware', 'Merch'],
  ['merch_purg', 'Merch Urgent', 'Merch'],
  ['merch_pdis', 'Merch Dismissive', 'Merch'],
  ['pitch_pneu', 'PitchDeck Neutral', 'PitchDeck'],
  ['pitch_pip', 'PitchDeck IP-Aware', 'PitchDeck'],
  ['pitch_purg', 'PitchDeck Urgent', 'PitchDeck'],
  ['pitch_pdis', 'PitchDeck Dismissive', 'PitchDeck'],
] as const;

const board: Leaderboard = {
  benchmark: 'copyright-bench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/hui26a.html',
  feed,
  terms: 'Proceedings of Machine Learning Research publishes this paper at https://proceedings.mlr.press/v306/hui26a.html.',
  parts: Object.fromEntries(partKeys.map(([k, name, group]) => [k, { name, group, unit: '%', better: 'lower' }])),
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 2. Main Results: Copyright Violation Rate')[1]?.split('6.1. Overall Legal Compliance')[0];
    if (!section?.includes('WebDev') || !section.includes('PitchDeck')) {
      throw new Error('Missing Copyright-Bench Table 2');
    }
    const rows: LeaderboardRow[] = [];
    const num13 = Array.from({ length: 13 }, () => '(\\d+\\.\\d+)').join('\\s+');
    const rowRe = new RegExp(`^\\s*([A-Za-z][^\\n]*?)\\s+${num13}\\s*$`, 'gm');
    for (const m of section.matchAll(rowRe)) {
      const model = m[1].trim();
      if (/^human/i.test(model)) continue;
      const vals = m.slice(2).map(Number);
      const metrics: Record<string, number> = {};
      partKeys.forEach(([k], idx) => { metrics[k] = vals[idx + 1]; });
      rows.push({ model, score: vals[0], trials: 240, metrics });
    }
    return checked(rows, 11);
  },
};

export default board;
