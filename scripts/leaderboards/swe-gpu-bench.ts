// SWE-GPU-Bench (ByteDance, arXiv:2611.41278): repository-level GPU software engineering benchmark across 30 repos.
// Reads the current general-set evaluation table (378 tasks) from the official project website, keeping historical
// retained-subset rows with differing denominators separate.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';

const URL = 'https://chenfengshijie.github.io/SWE-GPU-Bench-website/';

const board: Leaderboard = {
  benchmark: 'swe-gpu-bench',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published on the SWE-GPU-Bench project site by the authors.',
  stats: {
    patchRate: { name: 'Patch apply rate', unit: '%', better: 'higher' },
    compileRate: { name: 'Compile rate', unit: '%', better: 'higher' },
  },
  async fetch() { return gpuRows(await fetchText(URL)); },
};

export function gpuRows(html: string): LeaderboardRow[] {
  const current = [...html.matchAll(/<table\b[^>]*\bid="current-table"[^>]*>([\s\S]*?)<\/table>/gi)];
  if (current.length !== 1 || !/General \(correctness\) has 378 records/.test(text(html)) ||
    !current[0][1].includes('Updated general set')) throw new Error('SWE-GPU-Bench general set changed');
  const [head, ...body] = tables(current[0][0])[0];
  if (head.map(c => c.text).join('|') !== 'Model|Test % ↓|Compile %|Patch %' || body.length < 5)
    throw new Error('Incomplete SWE-GPU-Bench comparison');
  const seen = new Set<string>();
  return body.map(row => {
    const label = row[0]?.html.match(/^([^<]+)<span class="framework-badge">([^<]+)<\/span>$/);
    const numeric = row.slice(1).map(c => /^\d+(?:\.\d+)?$/.test(c.text) ? Number(c.text) : NaN);
    if (!label || !text(label[1]) || !text(label[2]) || seen.has(row[0].text) ||
        numeric.length !== 3 || numeric.some(n => !Number.isFinite(n) || n > 100))
      throw new Error('Malformed SWE-GPU-Bench row');
    seen.add(row[0].text);
    const [score, compileRate, patchRate] = numeric;
    if (score > compileRate || compileRate > patchRate) throw new Error('Inconsistent SWE-GPU-Bench rates');
    return { model: text(label[1]), harness: text(label[2]), setting: 'General set (378 tasks)', score,
      metrics: { patchRate, compileRate } };
  });
}
export default board;
