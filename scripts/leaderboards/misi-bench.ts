import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.10867';

const MODEL_MAP: Record<string, string> = {
  'GPT-41': 'GPT-4.1',
  'Claude Opus4': 'Claude Opus 4',
  'Claude Sonnet4.5': 'Claude Sonnet 4.5',
  'Claude Sonnet3.5': 'Claude 3.5 Sonnet',
  'Qwen3-vl-235b-a22b-thinking': 'Qwen3-VL-235B-A22B-Thinking',
  'Qwen2.5VL-7B-SFT': 'Qwen2.5-VL-7B-SFT (MiSI)',
  O3: 'o3',
  'O4-mini': 'o4-mini',
};

const PARTS_COLS: [number, string, string, string][] = [
  [3, 'translation', 'Translation', 'Unit Task'],
  [4, 'rotation', 'Rotation', 'Unit Task'],
  [5, 'zooming', 'Zooming', 'Unit Task'],
  [6, 'resLigPos', 'Res-Lig Interaction Pos.', 'Unit Task'],
  [7, 'resLigNeg', 'Res-Lig Interaction Neg.', 'Unit Task'],
  [8, 'transRot', 'Trans-Rot.', 'Composite Task'],
  [9, 'rotRot', 'Rot-Rot.', 'Composite Task'],
  [10, 'docking', 'Docking', 'Composite Task'],
  [11, 'interLocation', 'Interaction Location', 'Composite Task'],
  [12, 'pocLigInter', 'Pocket-Ligand Interaction', 'Composite Task'],
];

export default {
  benchmark: 'misi-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MiSI-Bench (arXiv:${ARXIV}) HTML Tables 1 and 2, arXiv.org perpetual non-exclusive license.`,
  headline: 'MiSI-Bench average accuracy (%) across molecular spatial intelligence tasks excluding near-random Trans-Rot. and Rot-Rot. tasks from Table 1, with all 10 task scores in parts and exact matching accuracy from Table 2 in stats.',
  parts: Object.fromEntries(PARTS_COLS.map(([, k, n, g]) => [k, { name: n, group: g }])),
  stats: {
    exactMatchAvg: { name: 'Exact Match Average', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /MiSI-Bench/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Exact Matching Accuracy/i.test(x.caption));
    if (!t1) throw new Error('misi-bench: Table 1 not found');

    const emMap = new Map<string, number>();
    for (const r of (t2?.rows ?? []).slice(2)) {
      const m = (r[0] ?? '').trim().toLowerCase();
      const v = firstNum(r[2]);
      if (m && v !== undefined) emMap.set(m, round(v, 2));
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Human Level|Reasoning Models|General Models|Our Model)$/i.test(raw)) continue;
      const avg = firstNum(r[2]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS_COLS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[key] = round(v, 2);
      }
      const em = emMap.get(raw.toLowerCase());
      if (em !== undefined) metrics.exactMatchAvg = em;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`misi-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
