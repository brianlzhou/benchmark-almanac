// The SWE-smith paper's Table 3 scores the two SWE-bench test sets.
// This board covers the two published 100-task SWE-smith adapter comparisons.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/laude-institute/harbor/main/adapters/swesmith/README.md';
const board: Leaderboard = {
  benchmark: 'swe-smith', host: 'Harbor', url: 'https://github.com/laude-institute/harbor/tree/main/adapters/swesmith', feed,
  terms: 'Harbor publishes the two SWE-smith comparisons in its public adapter README.',
  headline: 'Resolved rate on samples of 100 SWE-smith tasks. Each comparison uses a different model. Terminal-Bench appears in both comparisons.',
  reference: ['mini-swe-agent'],
  aliases: { 'claude-sonnet-4-20250514': 'claude-sonnet-4', 'claude-3-haiku-20240307': 'claude-3-haiku' },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = (await fetchText(feed)).replace(/\r/g, '');
    const section = raw.split('## Comparison with Original Benchmark (Parity)');
    const body = section[1]?.split('## Notes & Caveats');
    if (section.length !== 2 || body?.length !== 2) throw new Error('Review SWE-smith comparison boundaries');
    const steps = body[0].split(/^### Step /m);
    if (steps.length !== 3 || /^\s*\|/m.test(steps[0])) throw new Error('Review SWE-smith comparison count');
    const rows: LeaderboardRow[] = [];
    const pairs = [
      ['1: Original SWE-smith ↔ Terminal-Bench Adapter', 'claude-sonnet-4-20250514', 'Original Benchmark', 'TB Adapter'],
      ['2: Terminal-Bench Adapter ↔ Harbor Adapter', 'claude-3-haiku-20240307', 'TB Adapter', 'Harbor Adapter'],
    ] as const;
    for (const [index, [title, model, left, right]] of pairs.entries()) {
      const lines = steps[index + 1].trim().split('\n').map(s => s.trim()).filter(Boolean);
      if (lines.length !== 4 || lines[0] !== title || lines.slice(1).some(l => !l.startsWith('|') || !l.endsWith('|'))) {
        throw new Error('Review SWE-smith comparison format');
      }
      const [headers, divider, values] = lines.slice(1).map(l => l.split('|').slice(1, -1).map(s => s.trim()));
      const expected = ['Agent', 'Model', 'Metric', 'Number of Runs', 'Dataset Size', left + ' Performance', right + ' Performance'];
      if (headers.length !== 7 || divider.length !== 7 || values.length !== 7 ||
          headers.some((h, i) => h !== expected[i]) || divider.some(s => !/^:?-{3,}:?$/.test(s))) {
        throw new Error('Review SWE-smith comparison headers');
      }
      if (values[0] !== 'mini-swe-agent' || values[1] !== model || values[2] !== 'Resolved Rate (%)' ||
          values[3] !== 'N/A' || values[4] !== '100 tasks') throw new Error('Review SWE-smith task and run coverage');
      for (const [j, platform] of [left, right].entries()) {
        const cell = values[j + 5];
        if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Invalid SWE-smith resolved rate');
        const setting = platform === 'TB Adapter' ? 'Terminal-Bench adapter' :
          platform === 'Harbor Adapter' ? 'Harbor adapter' : 'Original SWE-smith';
        rows.push({ model, harness: values[0], setting, score: Number(cell) });
      }
    }
    return rows;
  },
};
export default board;
