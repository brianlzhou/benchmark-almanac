// Berkeley Function Calling Leaderboard V1 evaluates single-turn and parallel function calls by AST and execution checks.
// Reads the archived 2024-07-06 V1 CSV from HuanzhiMao/BFCL-Result before V2 live scenarios were added.
import type { Leaderboard } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import v3 from './berkeley-function-calling-leaderboard-bfcl.ts';

const SNAPSHOT = '2024-07-06';
const FEED = `https://raw.githubusercontent.com/HuanzhiMao/BFCL-Result/main/${SNAPSHOT}/score-BFCL/data.csv`;

const PART_COLS = [
  'AST Summary',
  'Exec Summary',
  'Simple Function AST',
  'Python Simple Function AST',
  'Java Simple Function AST',
  'JavaScript Simple Function AST',
  'Multiple Functions AST',
  'Parallel Functions AST',
  'Parallel Multiple AST',
  'Simple Function Exec',
  'Python Simple Function Exec',
  'REST Simple Function Exec',
  'Multiple Functions Exec',
  'Parallel Functions Exec',
  'Parallel Multiple Exec',
  'Relevance Detection',
];

const parts: NonNullable<Leaderboard['parts']> = Object.fromEntries(
  PART_COLS.map((name) => [name, { name, unit: '%' }]),
);

const board: Leaderboard = {
  benchmark: 'bfcl-v1',
  url: 'https://github.com/HuanzhiMao/BFCL-Result',
  feed: FEED,
  terms: 'Archived BFCL V1 leaderboard CSV maintained in HuanzhiMao/BFCL-Result under Apache 2.0 at https://github.com/HuanzhiMao/BFCL-Result/blob/main/LICENSE.',
  parts,
  stats: {
    latency: { name: 'Mean latency', unit: 'seconds', better: 'lower' },
    latencyP95: { name: '95th percentile latency', unit: 'seconds', better: 'lower' },
  },
  aliases: {
    ...v3.aliases,
    'Claude-3.5-Sonnet-20240620': 'claude-3-5-sonnet',
  },
  async fetch() {
    const csv = parseCsv(await fetchText(FEED));
    if (!csv[0] || !('AST Summary' in csv[0]) || 'Live Acc' in csv[0]) {
      throw new Error('BFCL V1 snapshot columns changed');
    }
    const rows = csv
      .filter((r) => r.Model && /%$/.test(r['Overall Acc']))
      .map((r) => {
        const mode = r.Model.match(/\s*\(((FC|Prompt)\b[^)]*)\)\s*$/);
        const model = mode ? r.Model.slice(0, mode.index).trim() : r.Model.trim();
        const per1k = num(r['Cost ($ Per 1k Function Calls)']);
        const latency = num(r['Latency Mean (s)']);
        const latencyStd = num(r['Latency Standard Deviation (s)']);
        const latencyP95 = num(r['Latency 95th Percentile (s)']);
        const metrics: Record<string, number> = {
          ...(latency === undefined ? {} : { latency }),
          ...(latencyStd === undefined ? {} : { latencyStd }),
          ...(latencyP95 === undefined ? {} : { latencyP95 }),
        };
        for (const col of PART_COLS) {
          if (/^\d+(?:\.\d+)?%$/.test(r[col] ?? '')) metrics[col] = parseFloat(r[col]);
        }
        const link = r['Model Link']?.trim();
        const modeLabel = mode
          ? mode[1].trim() === 'FC'
            ? 'native function calling'
            : mode[1].trim() === 'Prompt'
              ? 'prompted'
              : mode[1].trim()
          : undefined;
        return {
          model,
          score: parseFloat(r['Overall Acc']),
          setting: modeLabel,
          license: r.License || undefined,
          link: link && /^https?:\/\//.test(link) ? link : undefined,
          date: SNAPSHOT,
          cost: per1k === undefined ? undefined : per1k / 1000,
          metrics,
        };
      });
    return checked(rows, 40);
  },
};

export default board;
