import type { Leaderboard } from './types.ts';
import { SWE_BENCH_FEED, SWE_BENCH_TERMS, SWE_BENCH_ALIASES, sweBenchRows, SWE_BENCH_BOARD } from './swe-bench-verified.ts';
const board: Leaderboard = { benchmark: 'swe-bench-verified-bash-only', url: 'https://www.swebench.com/', feed: SWE_BENCH_FEED, terms: SWE_BENCH_TERMS, aliases: SWE_BENCH_ALIASES, ...SWE_BENCH_BOARD, fetch: async () => (await sweBenchRows('Verified')).filter(r => /mini-swe-agent/i.test(r.harness ?? '')) };
export default board;
