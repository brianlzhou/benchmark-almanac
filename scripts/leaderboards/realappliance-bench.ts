import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://openaccess.thecvf.com/content/CVPR2026/papers/Gao_RealAppiance_Let_High-fidelity_Appliance_Assets_Controllable_and_Workable_as_Aligned_CVPR_2026_paper.pdf';

function cleanName(s: string): string {
  return s.replace(/\s*\[\d+\]\s*$/, '').replace(/\s+/g, ' ').trim();
}

function parseSlashTotals(sec: string, pickSecond: boolean): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?\[\d+\])\s+.*?\s+(\d+\.\d+)\/+(\d+\.\d+)\s*$/);
    if (!m) continue;
    const label = cleanName(m[1]);
    if (isRefRow(label)) continue;
    out.set(label, Number(pickSecond ? m[3] : m[2]));
  }
  return out;
}

function parseSingleTotals(sec: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const line of sec.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?\[\d+\])\s+(?:\d+\.\d+\s+){10,}(\d+\.\d+)\s*$/);
    if (!m) continue;
    const label = cleanName(m[1]);
    if (isRefRow(label)) continue;
    out.set(label, Number(m[2]));
  }
  return out;
}

const MODEL_MAP: Record<string, string> = {
  'Qwen3-VL 8B Thinking': 'Qwen3-VL-8B-Thinking',
  'Qwen3-VL 8B Instruct': 'Qwen3-VL-8B-Instruct',
  'Qwen3-VL 235B Thinking': 'Qwen3-VL-235B-A22B-Thinking',
  'Qwen3-VL 235B Instruct': 'Qwen3-VL-235B-A22B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'realappliance-bench',
  static: 'paper',
  url: 'https://openaccess.thecvf.com/content/CVPR2026/html/Gao_RealAppiance_Let_High-fidelity_Appliance_Assets_Controllable_and_Workable_as_Aligned_CVPR_2026_paper.html',
  feed: FEED,
  terms: 'Table 2 from the RealAppliance-Bench CVPR 2026 paper (CVF Open Access, CC BY 4.0).',
  headline: 'Mean Total score (%) averaged across all four independent RealAppliance-Bench tasks in Table 2: Manual Page Retrieval F1, Open-loop Planning TCR, Part Grounding Average, and Closed-loop Planning Adjustment SR.',
  parts: {
    manualRetrievalF1: { name: 'Task 1 Manual Page Retrieval F1', unit: '%' },
    openLoopTcr: { name: 'Task 2 Open-loop Planning TCR', unit: '%' },
    partGroundingAvg: { name: 'Task 3 Appliance Part Grounding Avg', unit: '%' },
    closedLoopSr: { name: 'Task 4 Closed-loop Adjustment SR', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const tab2 = sliceBetween(text, /Table 2\.\s*Comparison on RealAppliance-Bench/, /Full-process Inference task/, 30000);
    const t1 = sliceBetween(tab2, /Task 1:\s*Manual Page Retrieval/, /Task 2:\s*Open-loop Manipulation/, 12000);
    const t2 = sliceBetween(tab2, /Task 2:\s*Open-loop Manipulation/, /Task 3:\s*Appliance Part Grounding/, 12000);
    const t3 = sliceBetween(tab2, /Task 3:\s*Appliance Part Grounding/, /Task 4:\s*Close-loop Planning/, 12000);
    const t4 = tab2.slice(tab2.search(/Task 4:\s*Close-loop Planning/));

    const m1 = parseSlashTotals(t1, true);
    const m2 = parseSlashTotals(t2, false);
    const m3 = parseSlashTotals(t3, false);
    const m4 = parseSingleTotals(t4);

    const rows: LeaderboardRow[] = [];
    for (const [label, v1] of m1) {
      const v2 = m2.get(label);
      const v3 = m3.get(label);
      const v4 = m4.get(label);
      if (v2 === undefined || v3 === undefined || v4 === undefined) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[label] ?? label),
        score: round((v1 + v2 + v3 + v4) / 4, 2),
        metrics: { manualRetrievalF1: v1, openLoopTcr: v2, partGroundingAvg: v3, closedLoopSr: v4 },
      });
    }
    if (rows.length < 12) throw new Error('RealAppliance-Bench Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
