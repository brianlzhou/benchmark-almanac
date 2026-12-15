// Axis reuses the live board and even updates numbers inside old "first results" posts.
// This comparison fixes the date, methodology, text-only protocol and the five harness builds.
import { createHash } from 'node:crypto';
import { tables, text } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const article = 'https://www.axisspatial.com/blog/same-model-different-harness';
const versions = ['Terminus-2 2.0.0', 'Claude Code 2.1.286', 'Codex 0.162.0', 'Kimi Code 2.1.1', 'Qwen Code 0.26.0'];

export default {
  benchmark: 'spatial-agent-index',
  url: article,
  feed: article,
  static: 'paper',
  terms: 'Axis Spatial permits reuse of these scores with credit and a link to the source (https://www.axisspatial.com/arena/methodology/data-policy).',
  headline: 'Axis Spatial reported text-only v1 scores for 488 tasks on November 6, 2026. Each of the 12 open-weight models had one attempt per task in each configuration. Costs include failed attempts at list prices. Axis used a request translator for Codex and Claude Code. It patched Kimi Code to preserve tool names. Harnesses include ' + versions.join(', ') + '.',
  reference: ['Terminus-2'],
  harnesses: 'system',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(article);
    const blocks = html.match(/<article\b[^>]*>[\s\S]*?<\/article>/gi) ?? [];
    if (blocks.length !== 1) throw new Error('Expected one Axis Spatial article');
    const block = blocks[0];
    const prose = text(block);
    const markers = [
      'Geospatial Agent Index, results of 6 November 2026.',
      'Geospatial Agent Benchmarks, methodology version 1.0.',
      'one scored attempt (pass@1) at each of 488 tasks',
      'Earth-Bench V2', 'GeoBenchX', 'GS-QA2', ...versions,
    ];
    if (!markers.every(marker => prose.includes(marker))) throw new Error('Changed Axis Spatial v1 protocol');
    // Axis patched Kimi Code and translated requests for two other harnesses.
    // An edit to the protocol can change the interpretation of every unchanged table cell.
    const method = prose.match(/How we measured (.*?) What we found/)?.[1];
    if (!method || createHash('sha256').update(method).digest('hex') !== 'f2c0a36a3f12c6c1ead35395fa7048899e2bebe61c463a86ebacfd7527c91e0f')
      throw new Error('Changed Axis Spatial harness setup, scoring protocol or cost basis');
    const all = tables(block);
    if (all.length !== 1) throw new Error('Expected one harness comparison');
    const cells = all[0].map(row => row.map(cell => cell.text));
    // A dated correction requires review. Ignore markup-only changes around the cells.
    const digest = createHash('sha256').update(JSON.stringify(cells)).digest('hex');
    if (digest !== '4af71428db026069f2f4a6535dad5eab8089b69be1ed73b0c257a129f490c609')
      throw new Error('Changed Axis Spatial November 6 comparison');
    const rows: LeaderboardRow[] = [];
    for (const [name, comparison] of cells.slice(1)) {
      const agent = name.match(/^(.+) \((high|max|xhigh|Reasoning)\)$/);
      if (!agent) throw new Error('Unexpected model and reasoning level');
      for (const run of comparison.split(', ')) {
        const match = run.match(/^(Terminus-2|Codex|Claude Code|Kimi Code|Qwen Code) (\d+) \(\$(\d+\.\d+)\)$/);
        if (!match) throw new Error('Unexpected harness result');
        // Preserve the printed index, even where a gap used unpublished decimals.
        // November 6 dates the comparison. Axis does not give individual run dates.
        rows.push({ model: agent[1], setting: agent[2], harness: match[1], score: Number(match[2]),
          cost: Number(match[3]), trials: 1, open: true });
      }
    }
    if (rows.length !== 25) throw new Error('Incomplete v1 comparison');
    return rows;
  },
} satisfies Leaderboard;
