// Lip Reading in the Wild (LRW) evaluates word-level visual speech recognition across 500 English words in BBC broadcasts.
// Reads Tables 1 and 2 (visual-only and audio-only lipreading architectures on LRW) from the official TCN lipreading README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED =
  'https://raw.githubusercontent.com/mpc001/Lipreading_using_Temporal_Convolutional_Networks/master/README.md';

const board: Leaderboard = {
  benchmark: 'lip-reading-in-the-wild',
  url: 'https://github.com/mpc001/Lipreading_using_Temporal_Convolutional_Networks',
  feed: FEED,
  terms: 'The repository authors publish LRW model-zoo accuracies in the public GitHub repository README.',
  async fetch() {
    const md = await fetchText(FEED);
    const tbls = markdownTables(md).filter((t) => t[0]?.[0] === 'Architecture' && t[0]?.[1] === 'Acc.');
    if (tbls.length < 2) throw new Error('LRW Model Zoo tables missing');
    const rows: LeaderboardRow[] = [];
    for (let ti = 0; ti < 2; ti++) {
      let modality = ti === 1 ? 'visual-only, legacy preprocessing' : '';
      for (const r of tbls[ti].slice(1)) {
        const name = (r[0] ?? '').trim();
        const acc = Number((r[1] ?? '').trim());
        if (!name) continue;
        if (/^Audio-only$/i.test(name)) {
          modality = 'audio-only';
          continue;
        }
        if (/^Visual-only$/i.test(name)) {
          modality = ti === 1 ? 'visual-only, legacy preprocessing' : 'visual-only';
          continue;
        }
        if (!Number.isFinite(acc)) continue;
        // Skip audio-only models since LRW evaluates visual lipreading
        if (modality === 'audio-only') continue;
        rows.push({
          model: name,
          score: acc,
          setting: modality,
        });
      }
    }
    return checked(rows, 8);
  },
};

export default board;
