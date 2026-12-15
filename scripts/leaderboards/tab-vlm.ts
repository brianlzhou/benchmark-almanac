import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.15071';

// Section 4.1 explicitly specifies Qwen2-VL-7B-Instruct, Qwen2-VL-2B-Instruct,
// Qwen2.5-VL-7B-Instruct, and Qwen2.5-VL-3B-Instruct. GPT-4o and GPT-4o-mini omit
// snapshot dates and are guarded via guardSnapshot.
export default {
  benchmark: 'tab-vlm',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TAB-VLM (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline: 'Overall accuracy (%) averaged over five runs across 600 Indian archaeological artifact temporal-reasoning questions from Table 1, with all six task categories in parts.',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'GPT-5-mini': 'gpt-5-mini',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-3B': 'qwen2-5-vl-3b',
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'InternVL3-8B': 'internvl3-8b',
    'InternVL3-2B': 'internvl3-2b',
  },
  parts: {
    stylePeriod: { name: 'Style-Period Attribution' },
    chronSeq: { name: 'Chronological Sequence' },
    mfgTech: { name: 'Manufacturing Technique' },
    materialAvail: { name: 'Material Availability' },
    periodGroup: { name: 'Period Grouping' },
    oddOneOut: { name: 'Odd-One-Out Period' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 1\b/i.test(x.caption) && /TAB-VLM benchmark/i.test(x.caption),
    );
    if (!t) throw new Error('tab-vlm: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source Models$/i.test(heading)) open = true;
        else if (/^Proprietary Models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[1]);
      if (score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['stylePeriod', 2], ['chronSeq', 3], ['mfgTech', 4],
        ['materialAvail', 5], ['periodGroup', 6], ['oddOneOut', 7],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 1);
      }

      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(raw),
        trials: 5,
        score: round(score, 1),
        metrics,
      });
    }

    if (rows.length < 10) throw new Error(`tab-vlm: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
