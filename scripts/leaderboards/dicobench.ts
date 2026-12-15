import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2606.26602';

export default {
  benchmark: 'dicobench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DiCoBench (arXiv:${ARXIV}) HTML Table 1 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Average accuracy (%) across eight multi-image difference and commonality reasoning subtasks from Table 1, with all four Difference and four Commonality subtasks in parts.',
  aliases: {
    'Gemini-3-Pro': 'gemini-3-pro',
    'Gemini-3-Flash': 'gemini-3-flash',
    'GPT-o4-mini': 'o4-mini',
    'GPT-4.1-mini': 'gpt-4-1-mini',
    'GPT-4.1': 'gpt-4-1',
    'GPT-5': 'gpt-5',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'Gemma3-12B': 'gemma-3-12b',
    'Gemma3-27B': 'gemma-3-27b',
    'InternVL3.5-241B-A28B': 'internvl3-5-241b-a28b',
    'Qwen3.5-35B-A3B': 'qwen3-5-35b-a3b',
  },
  parts: {
    diffAttr: { name: 'Attribute Difference', group: 'Difference' },
    diffEnt: { name: 'Entity Difference', group: 'Difference' },
    diffSpa: { name: 'Spatial Relationship Difference', group: 'Difference' },
    diffRea: { name: 'Difference Reasoning', group: 'Difference' },
    commIns: { name: 'Instance Commonality', group: 'Commonality' },
    commCat: { name: 'Category Commonality', group: 'Commonality' },
    commSpa: { name: 'Spatial Commonality', group: 'Commonality' },
    commRea: { name: 'Commonality Reasoning', group: 'Commonality' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /DiCoBench/i.test(x.caption),
    );
    if (!t) throw new Error('dicobench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source Models$/i.test(heading)) open = true;
        else if (/^Closed-source Models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[9]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['diffAttr', 1], ['diffEnt', 2], ['diffSpa', 3], ['diffRea', 4],
        ['commIns', 5], ['commCat', 6], ['commSpa', 7], ['commRea', 8],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(raw),
        score: round(score, 1),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`dicobench: expected 18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
