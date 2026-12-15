import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, cleanLtxCell, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.22466';

const MODEL_MAP: Record<string, string> = {
  'Claude-3.7V Sonnet': 'Claude 3.7 Sonnet',
  'LLaVA-Onevision / Next-7B': 'LLaVA-OneVision-7B',
  'Qwen2.5-VL-3B': 'Qwen2.5-VL-3B-Instruct',
  'Qwen2.5-VL-7B': 'Qwen2.5-VL-7B-Instruct',
  'Qwen2.5-VL-32B': 'Qwen2.5-VL-32B-Instruct',
  'Qwen2.5-VL-72B': 'Qwen2.5-VL-72B-Instruct',
};

function parseOuterRows(figHtml: string): string[][] {
  const flat = figHtml.replace(
    /<table\b[^>]*class="[^"]*\bltx_tabular\b[^"]*"[^>]*>(?![\s\S]*ltx_tbody)[\s\S]*?<\/table>/gi,
    (inner) => cleanLtxCell(inner),
  );
  const rows: string[][] = [];
  for (const tr of flat.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...tr[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => cleanLtxCell(c[1]));
    if (cells.length >= 15) rows.push(cells);
  }
  return rows;
}

export default {
  benchmark: 'roadscenebench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RoadSceneBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'Overall precision (%) across six mid-level road semantic reasoning dimensions on RoadSceneBench from Table 2, with per-dimension precision in parts and overall recall in stats.',
  parts: {
    laneCount: { name: 'Lane Count Precision', group: 'Road Semantics' },
    egoLane: { name: 'Ego-Lane Index Precision', group: 'Road Semantics' },
    laneChange: { name: 'Lane Change Feasibility Precision', group: 'Road Semantics' },
    trafficCond: { name: 'Traffic Condition Precision', group: 'Road Semantics' },
    roadScene: { name: 'Road Scene Precision', group: 'Road Semantics' },
    roadTopology: { name: 'Road Topology Precision', group: 'Road Semantics' },
  },
  stats: {
    overallRecall: { name: 'Overall Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const figs = [...html.matchAll(/<figure\b[^>]*class="[^"]*\bltx_table\b[^"]*"[^>]*>([\s\S]*?)<\/figure>/gi)].map((m) => m[1]);
    const fig = figs.find((f) => /Table 2\b/i.test(f) && /RoadSceneBench/i.test(f));
    if (!fig) throw new Error('roadscenebench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of parseOuterRows(fig)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Metric|Closed-Source|Open-Source)$/i.test(raw)) continue;
      const overallP = firstNum(r[13]);
      const overallR = firstNum(r[14]);
      if (overallP === undefined || overallR === undefined) continue;
      const metrics: Record<string, number> = { overallRecall: round(overallR, 2) };
      const pCols: [string, number][] = [
        ['laneCount', 1], ['egoLane', 3], ['laneChange', 5],
        ['trafficCond', 7], ['roadScene', 9], ['roadTopology', 11],
      ];
      for (const [k, idx] of pCols) {
        const v = firstNum(r[idx]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(overallP, 2),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`roadscenebench: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
