// SWE-Marathon v1.2 (Abundant AI), the current board since November 2026. swe-marathon.org's Vite bundle
// (/assets/index-<hash>.js) holds the v1.2 board as one object, `{version:`v1.2`,...,leaderboard:[...]}`: per
// model, scaffold and reasoning effort, pass1 (pass@1 over the logged trials, 0 to 100, the ranking) and tokAvg,
// the mean total tokens per trial in millions. pass1 is the score, and the scaffold is the harness. The v1.1 board
// is swe-marathon-1-1.ts and the v1.0 archive is swe-marathon.ts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { SWEM_PAGE, SWEM_TERMS, backtickLiteral, swemBundle } from './swe-marathon-1-1.ts';

interface Entry {
  name: string;
  scaffold: string;
  reasoningEffort?: string;
  pass1: number | null;
  tokAvg?: number | null;
  nLoggedTrials?: number;
  ref?: boolean;
}

const board: Leaderboard = {
  benchmark: 'swe-marathon-1-2',
  url: SWEM_PAGE,
  feed: `${SWEM_PAGE}assets/index-<hash>.js (v1.2 leaderboard array, pass1)`,
  terms: SWEM_TERMS,
  harnesses: 'system',
  reference: ['Terminus 2'],
  stats: {
    totalTokens: { name: 'Total tokens', unit: 'tokens', note: 'Mean total tokens used per trial.' },
  },
  async fetch() {
    const { js } = await swemBundle();
    const at = js.search(/version:`v1\.2`,/);
    if (at < 0) throw new Error('v1.2 board not found in the SWE-Marathon bundle');
    const lb = js.indexOf('leaderboard:[', at);
    if (lb < 0 || lb - at > 400) throw new Error('v1.2 leaderboard array not found in the SWE-Marathon bundle');
    const list = backtickLiteral<Entry[]>(js, lb + 'leaderboard:'.length);
    const rows: LeaderboardRow[] = [];
    for (const e of list) {
      if (e.ref || typeof e.pass1 !== 'number') continue;
      rows.push({
        model: e.name,
        score: Number(e.pass1.toFixed(2)),
        setting: e.reasoningEffort || undefined,
        harness: e.scaffold.replace(/\s+v\d[\d.]*$/, ''),
        trials: e.nLoggedTrials,
        metrics: typeof e.tokAvg === 'number' ? { totalTokens: e.tokAvg * 1_000_000 } : undefined,
      });
    }
    if (rows.length < 5) throw new Error(`v1.2 board has only ${rows.length} rows`);
    return rows;
  },
};
export default board;
