import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.23219';

const PARTS_SPEC: [number, string, string, string][] = [
  [3, 'sceneClass', 'Scene Classification', 'Perception'],
  [4, 'orientClass', 'Orientation Classification', 'Perception'],
  [5, 'envState', 'Environment State', 'Perception'],
  [6, 'urbanOcr', 'Urban OCR', 'Perception'],
  [7, 'caCount', 'Class-Agnostic Counting', 'Perception'],
  [8, 'reCount', 'Referring Expression Counting', 'Perception'],
  [9, 'targetBack', 'Target Backtracking', 'Cognition'],
  [10, 'crossObj', 'Cross-Object Reasoning', 'Cognition'],
  [11, 'intentAnal', 'Intent Analysis and Prediction', 'Cognition'],
  [12, 'sceneAttri', 'Scene Attribute Understanding', 'Cognition'],
  [13, 'sceneDamage', 'Scene Damage Assessment', 'Cognition'],
  [14, 'scenePred', 'Scene Analysis and Prediction', 'Cognition'],
  [15, 'eventTrace', 'Event Tracing', 'Cognition'],
  [16, 'eventUnder', 'Event Understanding', 'Cognition'],
  [17, 'eventPred', 'Event Prediction', 'Cognition'],
  [18, 'temporalOrder', 'Temporal Ordering', 'Cognition'],
  [19, 'swarmPlan', 'Swarm Collaborative Planning', 'Planning'],
  [20, 'groundPlan', 'Ground-Target Planning', 'Planning'],
  [21, 'airGroundPlan', 'Air-Ground Collaborative Planning', 'Planning'],
];

export default {
  benchmark: 'mm-uavbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MM-UAVBench (arXiv:${ARXIV}) HTML Table 2, arXiv.org perpetual non-exclusive license.`,
  headline: 'MM-UAVBench overall accuracy (%) across 19 low-altitude UAV perception, cognition, and planning sub-tasks from Table 2.',
  parts: Object.fromEntries(PARTS_SPEC.map(([, key, name, group]) => [key, { name, group }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Experimental results on MM-UAVBench/i.test(x.caption));
    if (!t) throw new Error('mm-uavbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:API-based|Open-source|Baseline)$/i.test(raw)) continue;
      const avg = firstNum(r[2]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS_SPEC) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[key] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 16) throw new Error(`mm-uavbench: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
