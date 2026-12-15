// WHAMR extends WSJ0-2mix with ambient noise and simulated room reverberation across 3,000 speech mixtures.
// Table 2 of the benchmark-introducing paper publishes scale-invariant signal-to-distortion ratio improvement (SI-SDRi, dB) for Conv-TasNet and TasNet-BLSTM.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/1910.10279';

const board: Leaderboard = {
  benchmark: 'whamr',
  static: 'paper',
  url: 'https://arxiv.org/abs/1910.10279',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/1910.10279 with robots.txt allowing HTML access.',
  headline: 'Noisy reverberant speech separation SI-SDR improvement (dB, higher is better) in Table 2',
  stats: {
    output_sisdr: { name: 'Output SI-SDR', unit: 'score', better: 'higher' },
    reverb_only: { name: 'Reverb-only SI-SDRi', unit: 'score', better: 'higher' },
    noise_only: { name: 'Noise-only SI-SDRi', unit: 'score', better: 'higher' },
    clean: { name: 'Clean SI-SDRi', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.includes('Conv-TasNet') && tbl[0]?.includes('TasNet-BLSTM'),
    );
    if (!t) throw new Error('WHAMR Table 2 not found');

    const cleanRow = t.find((r, i) => i >= 2 && !r[0] && !r[1]);
    const noiseRow = t.find((r, i) => i >= 2 && r[0] === '✓' && !r[1]);
    const reverbRow = t.find((r, i) => i >= 2 && !r[0] && r[1] === '✓');
    const bothRow = t.find((r, i) => i >= 2 && r[0] === '✓' && r[1] === '✓');
    if (!bothRow) throw new Error('WHAMR Noise+Reverb row not found');

    const models: [string, number, number][] = [
      ['Conv-TasNet', 3, 4],
      ['TasNet-BLSTM', 5, 6],
    ];
    const rows: LeaderboardRow[] = [];
    for (const [model, outCol, deltaCol] of models) {
      const score = num(bothRow[deltaCol]);
      if (score === undefined) throw new Error(`Missing WHAMR score for ${model}`);
      const metrics: Record<string, number> = {};
      const out = num(bothRow[outCol]);
      const rev = reverbRow ? num(reverbRow[deltaCol]) : undefined;
      const noi = noiseRow ? num(noiseRow[deltaCol]) : undefined;
      const cln = cleanRow ? num(cleanRow[deltaCol]) : undefined;
      if (out !== undefined) metrics.output_sisdr = out;
      if (rev !== undefined) metrics.reverb_only = rev;
      if (noi !== undefined) metrics.noise_only = noi;
      if (cln !== undefined) metrics.clean = cln;
      rows.push({ model, setting: 'Noise + Reverb', score, metrics });
    }
    return checked(rows);
  },
};

export default board;
