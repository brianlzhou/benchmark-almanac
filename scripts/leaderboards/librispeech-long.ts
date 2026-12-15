// The source reports no overall score. The headline is the plain mean of the 4 parts, computed by this importer.
// LibriSpeech-Long evaluates 4-minute spoken continuations of 10-second LibriSpeech test-clean prompts.
// Table 3 reports naturalness mean opinion score (N-MOS-T, 1 to 5) across four 1-minute intervals plus PPL, Gecko coherence, win rate vs SpeechSSM-2B and speaker similarity for 6 named models (skipping Ground Truth and unnamed ablations).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2412.18603v2';
const r3 = (v: number) => Math.round(v * 1000) / 1000;

function mosVal(cell: string | undefined): number | undefined {
  return num((cell ?? '').split(/±|\\pm/)[0]);
}

const board: Leaderboard = {
  benchmark: 'librispeech-long',
  static: 'paper',
  url: 'https://arxiv.org/abs/2412.18603',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2412.18603 with robots.txt allowing HTML access.',
  headline: 'Table 3 reports naturalness MOS separately for four 1-minute time intervals without an overall average, so this is the plain mean of the four N-MOS-T scores.',
  parts: {
    nmos1m: { name: 'N-MOS (0 to 1 min)', unit: 'score', better: 'higher' },
    nmos2m: { name: 'N-MOS (1 to 2 min)', unit: 'score', better: 'higher' },
    nmos3m: { name: 'N-MOS (2 to 3 min)', unit: 'score', better: 'higher' },
    nmos4m: { name: 'N-MOS (3+ min)', unit: 'score', better: 'higher' },
  },
  stats: {
    ppl: { name: 'ASR perplexity', unit: 'score', better: 'lower' },
    gecko: { name: 'Gecko coherence', unit: 'score', better: 'higher' },
    winVsSsm2b: { name: 'Win rate vs SpeechSSM-2B', unit: '%', better: 'higher' },
    spkrSim: { name: 'Speaker similarity', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Method' && g[2]?.[6] === '1min' && g[2]?.[7] === '1-2min');
    if (!t) throw new Error('LibriSpeech-Long Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(3)) {
      const raw = (r[0] ?? '').replace(/⊞/g, '').trim();
      if (!raw || /^Ground Truth$/i.test(raw) || /^with(out)?\b/i.test(raw)) continue;
      const m1 = mosVal(r[6]);
      const m2 = mosVal(r[7]);
      const m3 = mosVal(r[8]);
      const m4 = mosVal(r[9]);
      if (m1 === undefined || m2 === undefined || m3 === undefined || m4 === undefined) continue;
      const metrics: Record<string, number> = {
        nmos1m: m1,
        nmos2m: m2,
        nmos3m: m3,
        nmos4m: m4,
      };
      const ppl = num(r[1]);
      const gecko = num(r[2]);
      const win = num(r[3]);
      const spkr = num(r[5]);
      if (ppl !== undefined) metrics.ppl = ppl;
      if (gecko !== undefined) metrics.gecko = gecko;
      if (win !== undefined) metrics.winVsSsm2b = win;
      if (spkr !== undefined) metrics.spkrSim = spkr;
      rows.push({
        model: raw,
        score: r3((m1 + m2 + m3 + m4) / 4),
        metrics,
      });
    }
    return checked(rows, 6);
  },
};

export default board;
