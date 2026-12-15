// Terminal-Bench 2.0 publishes accuracy, rank, intervals and agent configurations.
// Its archived rows have no measured cost, tokens or time.
import { withTerminalComparison } from '../lib/boards/terminal-bench-comparison.ts';
import type { Leaderboard } from './types.ts';
import { makeTerminalBench } from '../lib/boards/terminal-bench.ts';

const board: Leaderboard = {
  ...makeTerminalBench({
    benchmark: 'terminal-bench-2-0',
    version: '2.0',
    pkg: 'terminal-bench/terminal-bench-2',
    name: '2-0',
    extras: true,
    aliases: {
      'Claude 4.6 Opus': 'claude-opus-4-6',
      'Claude 4.5 Sonnet': 'claude-sonnet-4-5',
      // the rows' model_names say moonshotai/Kimi-K2-Instruct-0905
      'Kimi K2 Instruct': 'kimi-k2-sep-2025',
      // model_names: Qwen/Qwen3-Coder-480B-A35B-Instruct-FP8
      'Qwen 3 Coder 480B': 'qwen3-coder-480b-a35b',
    },
  }),
  chart: undefined,
};
export default withTerminalComparison(board);
