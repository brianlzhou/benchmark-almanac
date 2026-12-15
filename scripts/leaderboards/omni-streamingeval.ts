import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTablesRaw,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.17360';

// Paper cites LiveCC (Chen et al., CVPR 2025), whose released instruct checkpoint is LiveCC-7B-Instruct.
const MODEL_MAP: Record<string, string> = {
  'LiveCC-Inst': 'LiveCC-7B-Instruct',
  'MiniCPM-o 4.5': 'MiniCPM-o 4.5',
};

export default {
  benchmark: 'omni-streamingeval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Omni-StreamingEval (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 2 and 3.`,
  headline:
    'Overall Omni-StreamingEval score (0 to 100) from Table 2, with six Real-Time Description subtasks and three Proactive Reminder subtasks in parts, and scenario averages plus Table 3 Temporal Sensitivity and Content Consistency in stats.',
  parts: {
    ct: { name: 'Commentator (CT)', group: 'Real-Time Description', unit: 'score', better: 'higher' },
    ir: { name: 'Information Retrieval (IR)', group: 'Real-Time Description', unit: 'score', better: 'higher' },
    omni: { name: 'Omni-Modal (Omni)', group: 'Real-Time Description', unit: 'score', better: 'higher' },
    wk: { name: 'World Knowledge (WK)', group: 'Real-Time Description', unit: 'score', better: 'higher' },
    ocr: { name: 'OCR', group: 'Real-Time Description', unit: 'score', better: 'higher' },
    fm: { name: 'Fine-Grained Motion (FM)', group: 'Real-Time Description', unit: 'score', better: 'higher' },
    er: { name: 'Event Reminder (ER)', group: 'Proactive Reminder', unit: 'score', better: 'higher' },
    per: { name: 'Periodic Event Reminder (PER)', group: 'Proactive Reminder', unit: 'score', better: 'higher' },
    cr: { name: 'Correction Reminder (CR)', group: 'Proactive Reminder', unit: 'score', better: 'higher' },
  },
  stats: {
    rtdAvg: { name: 'Real-Time Description Average', unit: 'score', better: 'higher' },
    prAvg: { name: 'Proactive Reminder Average', unit: 'score', better: 'higher' },
    temporalSensitivity: { name: 'Temporal Sensitivity (TS)', unit: 'score', better: 'higher' },
    contentConsistency: { name: 'Content Consistency (CC)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTablesRaw(html);

    const t2 = tables.find(
      (t) => /Table 2\b/i.test(t.caption) && /Omni-StreamingEval/i.test(t.caption),
    );
    const t3 = tables.find(
      (t) => /Table 3\b/i.test(t.caption) && /Real-Time Description/i.test(t.caption),
    );
    if (!t2 || !t3) throw new Error('omni-streamingeval: Table 2 or Table 3 not found');

    const rtdDims = new Map<string, { ts?: number; cc?: number }>();
    for (const r of t3.rows.slice(1)) {
      const m = (r[0] ?? '').trim();
      const dim = (r[1] ?? '').trim();
      const val = firstNum(r[2]);
      if (!m || val === undefined) continue;
      const cur = rtdDims.get(m) ?? {};
      if (/Temporal Sensitivity/i.test(dim)) cur.ts = val;
      else if (/Content Consistency/i.test(dim)) cur.cc = val;
      rtdDims.set(m, cur);
    }

    const colMap = [
      [1, 'ct'],
      [2, 'ir'],
      [3, 'omni'],
      [4, 'wk'],
      [5, 'ocr'],
      [6, 'fm'],
      [7, 'rtdAvg'],
      [8, 'er'],
      [9, 'per'],
      [10, 'cr'],
      [11, 'prAvg'],
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^human/i.test(raw)) continue;

      const overall = firstNum(r[12]);
      if (overall === undefined) continue;

      const metrics: Record<string, number> = {};
      for (const [idx, key] of colMap) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[key] = round(v, 2);
      }
      const dims = rtdDims.get(raw);
      if (dims?.ts !== undefined) metrics.temporalSensitivity = round(dims.ts, 2);
      if (dims?.cc !== undefined) metrics.contentConsistency = round(dims.cc, 2);

      rows.push({
        model: MODEL_MAP[raw] ?? raw,
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 7) throw new Error(`omni-streamingeval: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
