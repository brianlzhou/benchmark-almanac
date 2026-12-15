import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.11438';

export default {
  benchmark: 'vp-bench-mllm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VP-Bench (arXiv:${ARXIV}) HTML Table 4, licensed under CC BY-NC-ND 4.0.`,
  headline: 'Overall Stage 1 visual prompt perception accuracy (%) on VP-Bench from Table 4, with per-shape and per-problem-type accuracies in parts.',
  parts: {
    tag: { name: 'Tag', group: 'Visual Prompt Shape' },
    arrow: { name: 'Arrow', group: 'Visual Prompt Shape' },
    bbox: { name: 'BBox', group: 'Visual Prompt Shape' },
    contour: { name: 'Contour', group: 'Visual Prompt Shape' },
    mask: { name: 'Mask', group: 'Visual Prompt Shape' },
    oval: { name: 'Oval', group: 'Visual Prompt Shape' },
    point: { name: 'Point', group: 'Visual Prompt Shape' },
    scribble: { name: 'Scribble', group: 'Visual Prompt Shape' },
    enumeration: { name: 'Enumeration', group: 'Problem Type' },
    existence: { name: 'Existence', group: 'Problem Type' },
    roughLoc: { name: 'Rough Localization', group: 'Problem Type' },
    vpRef: { name: 'VP Reference', group: 'Problem Type' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4:/i.test(x.caption) && /VP/i.test(x.caption) && x.rows.length > 20);
    if (!t) throw new Error('vp-bench-mllm: Table 4 not found');

    const keys = [
      'tag', 'arrow', 'bbox', 'contour', 'mask', 'oval', 'point', 'scribble',
      'enumeration', 'existence', 'roughLoc', 'vpRef',
    ];
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:Human|Proprietary|Pre-trained|Fine-tuned|Average)/i.test(raw)) continue;
      const avg = firstNum(r[13]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`vp-bench-mllm: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
