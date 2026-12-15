// RS-CapRet, Table 1, Sydney image captioning rows, CIDEr and seven other caption metrics. Section 3 identifies the 7B Llama 2 decoder.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { aerialCaptions } from '../lib/boards/doi-aerial-captions.ts';

const feed = 'https://ml-for-rs.github.io/iclr2025/camera_ready/papers/53.pdf';

export default {
  benchmark: 'sydney-captions',
  url: 'https://ml-for-rs.github.io/iclr2025/camera_ready/papers/53.pdf',
  feed,
  host: 'RS-CapRet authors',
  static: 'paper',
  terms: 'The authors publish their results in the ICLR 2025 ML4RS workshop proceedings. The additional results link to the corresponding papers.',
  headline: 'The score is CIDEr for English image captions on Sydney-Captions. The other measures describe the same generated captions.',
  stats: {
    bleu1: { name: 'BLEU-1', unit: 'score', better: 'higher' },
    bleu2: { name: 'BLEU-2', unit: 'score', better: 'higher' },
    bleu3: { name: 'BLEU-3', unit: 'score', better: 'higher' },
    bleu4: { name: 'BLEU-4', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
    rouge: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    spice: { name: 'SPICE', unit: 'score', better: 'higher' },
  },
  async fetch() {
    return checked(await aerialCaptions(feed, 'Sydney'), 32);
  },
} satisfies Leaderboard;
