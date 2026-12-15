import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2610.29428';

// Section 4.1 explicitly specifies Gemini 3 Pro (gemini-3-pro-preview), Gemini 3 Flash
// (gemini-3-flash-preview), and Qwen3-VL 235B-A22B / 32B Instruct and Thinking variants.
const MODEL_MAP: Record<string, string> = {
  'Qwen3-VL-235B-Think': 'Qwen3-VL-235B-A22B-Thinking',
  'Qwen3-VL-235B-Inst': 'Qwen3-VL-235B-A22B-Instruct',
  'Qwen3-VL-32B-Think': 'Qwen3-VL-32B-Thinking',
  'Qwen3-VL-32B-Inst': 'Qwen3-VL-32B-Instruct',
};

export default {
  benchmark: 'vira-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VIRA-Bench (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline: 'Overall multiple-choice accuracy (%) across all 1,322 questions under the Video+ASR condition from Table 2, with layer averages and eight subtask accuracies in parts.',
  aliases: {
    'Qwen3-VL-235B-A22B-Thinking': 'qwen3-vl-235b-a22b',
    'Qwen3-VL-235B-A22B-Instruct': 'qwen3-vl-235b-a22b-instruct',
    'Qwen3-VL-32B-Thinking': 'qwen3-vl-32b-thinking',
    'Qwen3-VL-32B-Instruct': 'qwen3-vl-32b-instruct',
  },
  parts: {
    oeg: { name: 'Observable Evidence Grounding', group: 'Layer' },
    icr: { name: 'Interaction Contingency Reasoning', group: 'Layer' },
    srm: { name: 'Support-Response Modeling', group: 'Layer' },
    ai: { name: 'Action Identification', group: 'Subtask' },
    be: { name: 'Behavior Extraction', group: 'Subtask' },
    cr: { name: 'Content Recognition', group: 'Subtask' },
    sr: { name: 'Sequence Recognition', group: 'Subtask' },
    ca: { name: 'Causal Attribution', group: 'Subtask' },
    cf: { name: 'Contingent Feedback', group: 'Subtask' },
    sc: { name: 'Support Calibration', group: 'Subtask' },
    op: { name: 'Outcome Prediction', group: 'Subtask' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Leaderboard results under the Video\+ASR/i.test(x.caption),
    );
    if (!t) throw new Error('vira-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source$/i.test(heading)) open = true;
        else if (/^Closed-source$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const allCell = r[12] ?? '';
      const score = firstNum(allCell);
      if (score === undefined) continue;

      const ciM = allCell.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['ai', 1], ['be', 2], ['cr', 3], ['oeg', 4],
        ['sr', 5], ['ca', 6], ['cf', 7], ['icr', 8],
        ['sc', 9], ['op', 10], ['srm', 11],
      ];
      for (const [k, idx] of cols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 1);
      }

      const row: LeaderboardRow = {
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score: round(score, 1),
        metrics,
      };
      if (ciM) {
        row.low = round(Number(ciM[1]), 1);
        row.high = round(Number(ciM[2]), 1);
      }
      rows.push(row);
    }

    if (rows.length < 11) throw new Error(`vira-bench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
