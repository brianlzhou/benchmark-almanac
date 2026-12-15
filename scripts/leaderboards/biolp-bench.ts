// BioLP-bench tests whether language models can find the critical failure-causing mistake in a biological lab protocol.
// Reads Table 1 from the v3 bioRxiv preprint PDF (CC BY 4.0), averaged over 3 runs per model and skipping Human baseline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://www.biorxiv.org/content/10.1101/2024.08.21.608694v3.full.pdf';

const board: Leaderboard = {
  benchmark: 'biolp-bench',
  static: 'paper',
  url: 'https://www.biorxiv.org/content/10.1101/2024.08.21.608694v3',
  feed: FEED,
  terms: 'The BioLP-bench bioRxiv preprint is licensed under CC BY 4.0 at https://doi.org/10.1101/2024.08.21.608694.',
  aliases: {
    'Mistral Large 2': 'mistral-large-2-jul-2024',
  },
  async fetch() {
    const paper = await pdfText(FEED);
    const block = paper.split('LAB-bench ProtocolQA')[1]?.split('Table 1: Comparative performance')[0];
    if (!block?.includes('GPT-4o') || !block.includes('Mistral Large 2')) {
      throw new Error('BioLP-bench Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 ._-]+?)\s+(\d+(?:\.\d+)?)%\s+(?:\d+(?:\.\d+)?%|[—–-])\s*$/);
      if (!m) continue;
      const model = m[1].trim();
      if (/human/i.test(model)) continue;
      rows.push({
        model,
        score: Number(m[2]),
        trials: 3,
      });
    }
    return checked(rows, 8);
  },
};

export default board;
