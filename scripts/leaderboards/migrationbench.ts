import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { notModel } from '../lib/not-models.ts';

const feed = 'https://amazon-science.github.io/MigrationBench/leaderboard/';
const track = 'max-migration-java-selected-300-repos';
const header = ['Rank', 'Model', 'Approach', 'Agent Framework', 'Max Migration', 'Avg # LLM Calls', 'Date'];

// The authors designate maximal migration as primary (paper §7.1, Tables 2–3).
// The minimal table repeats "Max Migration" in its header. Identify the table
// by both enclosing headings before reading any cells.
function maximal(html: string) {
  const headings = [...html.matchAll(/<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/gi)];
  const hits = headings.filter((h) => h[1] === '3' && h[0].includes('id="' + track + '"'));
  if (hits.length !== 1 || !/^(?:🥇 )?Max Migration - java-selected \(300 repos\)$/.test(text(hits[0][2]))) {
    throw new Error('Review MigrationBench selected track');
  }
  const index = headings.indexOf(hits[0]);
  const parent = headings
    .slice(0, index)
    .filter((h) => h[1] === '2')
    .at(-1);
  if (!parent || text(parent[2]) !== 'Java 8 to Java 17 Migration')
    throw new Error('Review MigrationBench Java versions');
  const blocks = tables(html.slice(hits[0].index, headings[index + 1]?.index));
  const grid = blocks[0]?.map((row) => row.map((cell) => cell.text));
  if (blocks.length !== 1 || grid.length < 6 || JSON.stringify(grid[0]) !== JSON.stringify(header)) {
    throw new Error('Review MigrationBench columns or missing rows');
  }
  return grid.slice(1);
}

export default {
  benchmark: 'migrationbench',
  url: feed + '#' + track,
  feed,
  terms:
    'Amazon Science publishes the MigrationBench leaderboard on GitHub Pages. This reader uses its public aggregate results.',
  headline:
    'Maximal migration pass@1 for Java 8 to Java 17 on all 300 repositories in MigrationBench-Selected. The authors use this track for their main comparison. Each run must also update dependencies to the required versions.',
  harnesses: 'system',
  stats: {
    publishedRank: { name: 'Published rank', unit: 'count', better: 'lower' },
    callsPerRepo: { name: 'Mean model calls per repository', unit: 'count', better: 'lower' },
  },
  exactMetrics: ['callsPerRepo'],
  async fetch(): Promise<LeaderboardRow[]> {
    const seen = new Set<string>();
    let last = 100;
    return maximal(await fetchText(feed)).map((cells, index) => {
      const [rank, model, approach, harness, percent, calls, month] = cells;
      const key = JSON.stringify([model, approach, harness, month]);
      if (
        cells.length !== header.length ||
        rank !== String(index + 1) ||
        !model ||
        model === '-' ||
        notModel(model) ||
        !approach ||
        approach === '-' ||
        !harness ||
        harness === '-' ||
        !/^(0[1-9]|1[0-2])\/20\d\d$/.test(month) ||
        seen.has(key)
      ) {
        throw new Error('Review MigrationBench rank, identity or month');
      }
      seen.add(key);
      const score = Number(percent);
      const callsPerRepo = Number(calls);
      // A percentage rounded to two decimals must correspond to an integer
      // number of successes on this exact 300-repository evaluation.
      if (
        !/^\d{1,3}\.\d{2}$/.test(percent) ||
        score > last ||
        (Math.round(score * 3) / 3).toFixed(2) !== percent ||
        !/^\d+(?:\.\d+)?$/.test(calls) ||
        !Number.isFinite(callsPerRepo) ||
        callsPerRepo <= 0
      ) {
        throw new Error('Review MigrationBench pass rate or mean model calls');
      }
      last = score;
      // Keep the month without fabricating a day. Hybrid and Agentic runs
      // share a framework and can have the same headline result.
      return {
        model,
        harness,
        setting: approach + ' · ' + month,
        score,
        metrics: { publishedRank: Number(rank), callsPerRepo },
      };
    });
  },
} satisfies Leaderboard;
