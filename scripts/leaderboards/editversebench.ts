import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.20360';

export default {
  benchmark: 'editversebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EditVerseBench (arXiv:${ARXIV}, Table 2), arXiv.org perpetual non-exclusive license.`,
  parts: {
    pickScore: { name: 'Pick Score', group: 'Video Quality', unit: 'score', better: 'higher' },
    frameAlign: { name: 'Frame Alignment (CLIP)', group: 'Text Alignment', unit: 'score', better: 'higher' },
    videoAlign: { name: 'Video Alignment (ViCLIP)', group: 'Text Alignment', unit: 'score', better: 'higher' },
    clipConsistency: { name: 'CLIP Consistency', group: 'Temporal Consistency', unit: '%', better: 'higher' },
    dinoConsistency: { name: 'DINO Consistency', group: 'Temporal Consistency', unit: '%', better: 'higher' },
  },
  headline:
    'VLM-judged overall Editing Quality (0 to 9 scale, higher is better, GPT-4o judge summing Prompt Following, Edit Quality, and Background Consistency across 200 instruction-based video editing pairs) from Table 2 of EditVerseBench (arXiv:2509.20360), with Pick Score, text alignment, and temporal consistency in parts.',
  aliases: {
    'Runway Aleph': 'runway-gen4-aleph',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2\b/i.test(tbl.caption) && /EditVerseBench/i.test(tbl.caption),
    );
    if (!t) throw new Error('editversebench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 7) continue;
      const raw = cleanLtxCell(r[0]);
      const nums = r.slice(1, 7).map(firstNum);
      if (!raw || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const model = raw.replace(/\s*\(Ours\)\s*$/i, '').trim();
      rows.push({
        model,
        score: v[0],
        metrics: {
          pickScore: v[1],
          frameAlign: v[2],
          videoAlign: v[3],
          clipConsistency: v[4],
          dinoConsistency: v[5],
        },
      });
    }
    if (rows.length !== 7) throw new Error(`editversebench: expected 7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
