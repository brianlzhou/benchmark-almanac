// Vals Index v2.2: the board Vals AI keeps for the version that v2.3 replaced on 9 December 2026. It reports accuracy
// and per-test cost, and the shared Vals reader adds output tokens, latency and confidence intervals where the page
// has them. The eight parts are the benchmark versions that v2.2 used.
import type { Leaderboard } from './types.ts';
import { valsPage, valsRows, VALS_ALIASES, VALS_LATENCY_CHART, VALS_STATS, VALS_TERMS } from './vals-index.ts';

const SLUG = 'vals_index_v2_2';
const TASKS = {
  vibe_code_bench: 'vibe_code_bench',
  finance_agent: 'finance_agent',
  emb: 'emb',
  code_migration: 'code_migration',
  legal_research: 'legal_research',
  legal_agent_benchmark: 'legal_agent_benchmark',
  terminal_bench_4: 'terminal_bench_4',
  tax_agent_bench: 'tax_agent_bench',
};

const board: Leaderboard = {
  benchmark: 'vals-index-v2-2',
  url: valsPage(SLUG),
  feed: `${valsPage(SLUG)} (server-rendered leaderboard table)`,
  terms: VALS_TERMS,
  aliases: VALS_ALIASES,
  parts: {
    vibe_code_bench: { name: 'Vibe Code Bench v1.1.1', group: 'Benchmark' },
    finance_agent: { name: 'Finance Agent v2.1', group: 'Benchmark' },
    emb: { name: 'EMB v1.1', group: 'Benchmark' },
    code_migration: { name: 'Code Migration v1.1', group: 'Benchmark' },
    legal_research: { name: 'Legal Research', group: 'Benchmark' },
    legal_agent_benchmark: { name: 'HLAB-Vals-1.1', group: 'Benchmark' },
    terminal_bench_4: { name: 'Terminal-Bench 4.0', group: 'Benchmark' },
    tax_agent_bench: { name: 'Tax Agent', group: 'Benchmark' },
  },
  stats: VALS_STATS,
  chart: VALS_LATENCY_CHART,
  fetch: () => valsRows(SLUG, { tasks: TASKS, indexBoard: board, indexVersion: '2.2' }),
};
export default board;
