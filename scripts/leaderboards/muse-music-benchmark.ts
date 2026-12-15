import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.19055';

// Section 3.2 names Audio Flamingo 3, Qwen2.5-Omni (3B vs 7B unspecified), Gemini 2.5 Flash,
// and Gemini 2.5 Pro (no snapshot dates specified for Gemini).
const MODEL_MAP: Record<string, string> = {
  AF3: 'Audio Flamingo 3',
  Qwen: 'Qwen2.5-Omni (size unspecified)',
  Flash: 'Gemini 2.5 Flash',
  Pro: 'Gemini 2.5 Pro',
};

const TASK_KEYS = [
  'instId',
  'melShape',
  'oddballDet',
  'rhythmMatch',
  'pitchShift',
  'chordId',
  'chordSeqMatch',
  'keyMod',
  'syncopation',
  'meterId',
] as const;

export default {
  benchmark: 'muse-music-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from The MUSE Benchmark (arXiv:${ARXIV}, CC BY 4.0) HTML Table 2.`,
  headline:
    'Unweighted mean accuracy (%) across all ten music perception tasks (20 trials each) in Table 2, with per-task accuracies in parts.',
  parts: {
    instId: { name: 'Instrument ID', group: 'Beginner' },
    melShape: { name: 'Melody Shape ID', group: 'Beginner' },
    oddballDet: { name: 'Oddball Detection', group: 'Beginner' },
    rhythmMatch: { name: 'Rhythm Matching', group: 'Beginner' },
    pitchShift: { name: 'Pitch Shift Detection', group: 'Beginner' },
    chordId: { name: 'Chord ID', group: 'Advanced' },
    chordSeqMatch: { name: 'Chord Sequence Matching', group: 'Advanced' },
    keyMod: { name: 'Key Modulation', group: 'Advanced' },
    syncopation: { name: 'Syncopation', group: 'Advanced' },
    meterId: { name: 'Meter ID', group: 'Advanced' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table\s*2\b/i.test(x.caption) && /ten music perception tasks/i.test(x.caption),
    );
    if (!t) throw new Error('muse-music-benchmark: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const strategy = (r[0] ?? '').trim();
      const rawModel = (r[1] ?? '').trim();
      if (!strategy || !rawModel || isRefRow(rawModel)) continue;
      if (/^(Humans|Musicians|Chance)$/i.test(rawModel)) continue;
      if (!(rawModel in MODEL_MAP)) continue;

      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (let i = 0; i < TASK_KEYS.length; i++) {
        const v = firstNum(r[i + 2]);
        if (v !== undefined) {
          vals.push(v);
          metrics[TASK_KEYS[i]] = v;
        }
      }
      if (vals.length !== TASK_KEYS.length) continue;

      const score = round(vals.reduce((s, v) => s + v, 0) / vals.length, 2);
      // Section 3.2 notes Audio Flamingo 3 was run without chat history or few-shot examples.
      const setting = rawModel === 'AF3' ? `${strategy} (zero-shot)` : strategy;
      rows.push({
        model: guardSnapshot(MODEL_MAP[rawModel]),
        setting,
        score,
        metrics,
      });
    }

    if (rows.length < 8) throw new Error(`muse-music-benchmark: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
