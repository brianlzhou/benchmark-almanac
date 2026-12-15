// EffiBench measures execution time and memory efficiency of LLM-generated Python code against canonical human solutions.
// Reads leaderboard_table_20240606.csv from the live Hugging Face Space using Normalized Execution Time (NET, lower is better) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCsv, guardSnapshot } from '../lib/boards/lb-w3-hf-util.ts';

const SPACE = 'https://huggingface.co/spaces/EffiBench/effibench-leaderboard';
const FEED = `${SPACE}/raw/main/leaderboard_table_20240606.csv`;

const board: Leaderboard = {
  benchmark: 'effibench',
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space CSV file, permitted for automated reading under Hugging Face robots.txt.',
  headline: 'Normalized Execution Time (NET, ratio to canonical human solution, lower is better) on EffiBench at 10-second timeout, with memory efficiency and pass@1 in stats.',
  aliases: {
    'CodeLlama-34b-Instruct-hf': 'codellama-34b-instruct',
    'CodeLlama-70b-Instruct-hf': 'codellama-70b-instruct',
  },
  stats: {
    et: { name: 'Execution time', unit: 'seconds', better: 'lower' },
    maxNet: { name: 'Maximum normalized execution time', unit: 'score', better: 'lower' },
    netGt5: { name: 'Share with NET above 5x', unit: '%', better: 'lower' },
    mu: { name: 'Peak memory usage', unit: 'score', better: 'lower', note: 'Peak memory usage in megabytes.' },
    nmu: { name: 'Normalized memory usage (NMU)', unit: 'score', better: 'lower' },
    maxNmu: { name: 'Maximum normalized memory usage', unit: 'score', better: 'lower' },
    tmu: { name: 'Total memory usage', unit: 'score', better: 'lower', note: 'Memory-time integral in megabyte-seconds.' },
    ntmu: { name: 'Normalized total memory usage (NTMU)', unit: 'score', better: 'lower' },
    pass1: { name: 'Pass@1 correctness', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = cleanCsv(await fetchText(FEED));
    const rows: LeaderboardRow[] = [];
    for (const r of csv) {
      if ((r.Dataset ?? '').trim() !== 'EffiBench' || (r.Timeout ?? '').trim() !== '10') continue;
      const name = (r.model ?? '').trim();
      const net = Number(r.NET);
      if (!name || !Number.isFinite(net)) continue;
      const metrics: Record<string, number> = {};
      const add = (key: string, col: string) => {
        const v = Number(r[col]);
        if (Number.isFinite(v)) metrics[key] = v;
      };
      add('et', 'ET');
      add('maxNet', 'Max_NET');
      add('netGt5', 'NET>5');
      add('mu', 'MU');
      add('nmu', 'NMU');
      add('maxNmu', 'Max_NMU');
      add('tmu', 'TMU');
      add('ntmu', 'NTMU');
      add('pass1', 'pass1');
      rows.push({
        model: guardSnapshot(name),
        score: net,
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`EffiBench row count too low: ${rows.length}`);
    return rows;
  },
};

export default board;
