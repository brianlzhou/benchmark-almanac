// OmniMemBench evaluates long-term omni-modal agent memory across text, image, audio and video conversations.
// Table 4 (Omni track at 128K with original media, 6 systems) is the headline, with Table 22 (VL track at 128K with captioned audio) Overall stored in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.41580';

function dnum(s: string | undefined): number | undefined {
  return num(s?.trim().replace(/^\./, '0.').replace(/^-\./, '-0.'));
}

const PARTS: [string, string][] = [
  ['sh', 'Single-hop (SH)'],
  ['mh', 'Multi-hop (MH)'],
  ['tr', 'Temporal reasoning (TR)'],
  ['cr', 'Cross-modal reasoning (CR)'],
  ['adv', 'Adversarial (ADV)'],
  ['ref', 'Refusal (REF)'],
  ['upd', 'Knowledge update (UPD)'],
  ['sum', 'Summarization (SUM)'],
];

const board: Leaderboard = {
  benchmark: 'omnimembench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.41580',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.41580 with robots.txt allowing HTML access.',
  headline: 'Overall Omni-track score (128K context with original audio and video) from Table 4, with VL-track (captioned audio) Overall score from Table 22 in stats.',
  parts: Object.fromEntries(PARTS.map(([k, name]) => [k, { name, unit: 'score', better: 'higher' }])),
  stats: {
    vlTrackOverall: { name: 'VL track Overall (128K, captioned audio)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t4 = ts.find((g) => g[0]?.[0] === 'Model / method' && g[0]?.[1] === 'Paradigm' && g[0]?.[10] === 'Overall');
    const t22 = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'SH' && g[0]?.[9] === 'Overall');
    if (!t4 || !t22) throw new Error('OmniMemBench Table 4 or Table 22 not found');

    const vlMap = new Map<string, number>();
    for (const r of t22.slice(1)) {
      const m = (r[0] ?? '').trim();
      const s = dnum(r[9]);
      if (m && s !== undefined) vlMap.set(m, s);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t4.slice(1)) {
      const model = (r[0] ?? '').replace(/\s+[cr]$/, '').trim();
      const score = dnum(r[10]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      PARTS.forEach(([k], i) => {
        const v = dnum(r[i + 2]);
        if (v !== undefined) metrics[k] = v;
      });
      const vl = vlMap.get(model);
      if (vl !== undefined) metrics.vlTrackOverall = vl;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 6);
  },
};

export default board;
