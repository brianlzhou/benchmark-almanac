// Macroscope evaluated five hosted AI code-review tools on 118 real self-contained runtime bugs
// across 45 open-source repositories in 8 programming languages (September 17, 2025).
// The primary engineering post publishes an HTML table with exact counts and two-decimal detection rates.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://blog.macroscope.com/blog/code-review-benchmark';

const EXPECTED_TOOLS = ['Macroscope', 'CodeRabbit', 'Cursor Bugbot', 'Greptile', 'Graphite Diamond'] as const;

const board: Leaderboard = {
  benchmark: 'macroscope-ai-code-review-2025',
  url: FEED,
  feed: FEED,
  static: 'paper',
  terms: 'Macroscope publishes this benchmark report and results table publicly at https://blog.macroscope.com/blog/code-review-benchmark with no robots.txt disallow rule.',
  stats: {
    bugsEvaluated: { name: 'Bugs evaluated', unit: 'count', note: 'Greptile was evaluated on 72 bugs and Graphite Diamond on 115 due to access and availability limits.' },
    bugsDetected: { name: 'Bugs detected', unit: 'count', better: 'higher' },
    totalComments: { name: 'Total comments', unit: 'count', better: 'lower' },
    runtimeComments: { name: 'Runtime comments', unit: 'count' },
    avgCommentsPerPr: { name: 'Average comments per PR', unit: 'count', better: 'lower' },
    avgRuntimeCommentsPerPr: { name: 'Average runtime comments per PR', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const tableMatch = html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
    if (!tableMatch) throw new Error('Macroscope 2025 results table not found');
    const rowHtmls = [...tableMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1]);
    if (rowHtmls.length !== 6) throw new Error(`Macroscope 2025 expected 6 table rows, got ${rowHtmls.length}`);

    const headerCells = [...rowHtmls[0].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)].map((m) => text(m[1]));
    if (headerCells.slice(0, 8).join('|') !== 'Tool|Bugs Evaluated|Bugs Detected|Detection Rate|Total Comments|Runtime Comments|Avg / PR|Avg Runtime / PR') {
      throw new Error(`Macroscope 2025 table header changed: ${headerCells.join('|')}`);
    }

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < rowHtmls.length; i++) {
      const cells = [...rowHtmls[i].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => m[1]);
      if (cells.length < 10) throw new Error(`Macroscope 2025 row ${i} has ${cells.length} cells`);
      const altMatch = cells[0].match(/alt="([^"]+)"/i);
      const model = (altMatch ? text(altMatch[1]) : text(cells[0])).trim();
      if (!EXPECTED_TOOLS.includes(model as (typeof EXPECTED_TOOLS)[number])) {
        throw new Error(`Macroscope 2025 unexpected tool: ${model}`);
      }
      const vals = cells.slice(1, 8).map((c) => text(c));
      const bugsEvaluated = Number(vals[0]);
      const bugsDetected = Number(vals[1]);
      const rateMatch = vals[2].match(/^(\d+(?:\.\d+)?)%$/);
      if (!rateMatch || !Number.isInteger(bugsEvaluated) || !Number.isInteger(bugsDetected)) {
        throw new Error(`Macroscope 2025 bad counts for ${model}: ${vals.join('|')}`);
      }
      const score = Number(rateMatch[1]);
      const expected = Math.round((bugsDetected / bugsEvaluated) * 10000) / 100;
      if (Math.abs(score - expected) > 0.02) {
        throw new Error(`Macroscope 2025 rate mismatch for ${model}: ${score} vs ${expected}`);
      }
      const totalComments = Number(vals[3]);
      const runtimeComments = Number(vals[4]);
      const avgCommentsPerPr = Number(vals[5]);
      const avgRuntimeCommentsPerPr = Number(vals[6]);
      rows.push({
        model,
        score,
        metrics: {
          bugsEvaluated,
          bugsDetected,
          totalComments,
          runtimeComments,
          avgCommentsPerPr,
          avgRuntimeCommentsPerPr,
        },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
