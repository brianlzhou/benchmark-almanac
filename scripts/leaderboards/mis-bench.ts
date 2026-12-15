import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2609.22778';

const MODEL_MAP: Record<string, string> = {
  'Qwen2.5-VL-7B-Instruct': 'Qwen2.5-VL-7B',
  'Qwen3-Omni-30B-A3B-Instruct': 'Qwen3-Omni-30B-A3B',
  'InternVL3.5-8B-HF': 'InternVL3.5-8B',
  'Gemini-3.1-Pro-Preview': 'Gemini 3.1 Pro',
};

const DIM_KEYS: [string, number][] = [
  ['vf', 5],
  ['hpe', 6],
  ['per', 7],
  ['emo', 8],
  ['wau', 9],
  ['emp', 10],
  ['abc', 11],
  ['arrr', 12],
];

export default {
  benchmark: 'mis-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MIS-Bench (arXiv:${ARXIV}) HTML Table 3, licensed under CC BY-NC-SA 4.0.`,
  headline: 'Unweighted mean dimension-level ICC(3,1) score in percentage points across the eight Facilitative Interpersonal Skills dimensions from Table 3 (matching Section 4.2), with all eight dimensions in parts.',
  aliases: {
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen3-Omni-30B-A3B': 'qwen3-omni-30b-a3b',
    'InternVL3.5-8B': 'internvl3-5-8b',
  },
  parts: {
    vf: { name: 'Verbal Fluency', group: 'FIS Dimension' },
    hpe: { name: 'Hope and Positive Expectations', group: 'FIS Dimension' },
    per: { name: 'Persuasiveness', group: 'FIS Dimension' },
    emo: { name: 'Emotional Expression', group: 'FIS Dimension' },
    wau: { name: 'Warmth, Acceptance, and Understanding', group: 'FIS Dimension' },
    emp: { name: 'Empathy', group: 'FIS Dimension' },
    abc: { name: 'Alliance Bond Capacity', group: 'FIS Dimension' },
    arrr: { name: 'Alliance Rupture-Repair Responsiveness', group: 'FIS Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 3\b/i.test(x.caption) && /Overall performance comparison on MIS-Bench/i.test(x.caption),
    );
    if (!t) throw new Error('mis-bench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(1)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source MLLMs$/i.test(heading)) open = true;
        else if (/^Closed-source MLLMs$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /MLLMs$/i.test(raw)) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [k, idx] of DIM_KEYS) {
        const v = firstNum(r[idx]);
        if (v !== undefined) {
          const rv = round(v, 1);
          vals.push(rv);
          metrics[k] = rv;
        }
      }
      if (vals.length !== 8) continue;
      const meanIcc = round(vals.reduce((a, b) => a + b, 0) / vals.length, 1);
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score: meanIcc,
        metrics,
      });
    }

    if (rows.length < 9) throw new Error(`mis-bench: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
