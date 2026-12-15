// MMDocBench: fine-grained OCR-free visual document understanding and grounding across 15 tasks.
// Reads the live leaderboard data file /data/model_scores.js (not the unused /data/results/model_scores.js template).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://mmdocbench.github.io/#leaderboard';
const FEED = 'https://mmdocbench.github.io/data/model_scores.js';

interface Entry {
  Model: string;
  Type?: string;
  Source?: string;
  Date?: string;
  EM_ALL?: number | null;
  F1_ALL?: number | null;
  ANLS_ALL?: number | null;
  IOU_ALL?: number | null;
  IOU05_ALL?: number | null;
  EM_VP?: number | null;
  F1_VP?: number | null;
  ANLS_VP?: number | null;
  IOU_VP?: number | null;
  IOU05_VP?: number | null;
  EM_VR?: number | null;
  F1_VR?: number | null;
  ANLS_VR?: number | null;
  IOU_VR?: number | null;
  IOU05_VR?: number | null;
}

const board: Leaderboard = {
  benchmark: 'mmdocbench',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly by the MMDocBench authors on GitHub Pages with no robots.txt restrictions.',
  aliases: {
    'LLava-OV-Chat-72b': 'llava-onevision-72b',
  },
  parts: {
    emVp: { name: 'Visual Perception (EM)', group: 'Capability', unit: '%' },
    emVr: { name: 'Visual Reasoning (EM)', group: 'Capability', unit: '%' },
  },
  stats: {
    f1All: { name: 'F1 All', unit: '%', better: 'higher', note: 'Overall token F1 across all document tasks.' },
    anlsAll: { name: 'ANLS All', unit: '%', better: 'higher', note: 'Average Normalized Levenshtein Similarity across all tasks.' },
    iouAll: { name: 'IoU All', unit: '%', better: 'higher', note: 'Mean bounding-box grounding IoU across all tasks.' },
    iou05All: { name: 'IoU@0.5 All', unit: '%', better: 'higher', note: 'Grounding accuracy at IoU threshold 0.5.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await fetchText(FEED);
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('MMDocBench score_table object missing');
    // Normalize non-JSON NaN tokens without executing JS
    const jsonText = raw.slice(start, end + 1).replace(/:\s*NaN\b/g, ': null');
    const table = JSON.parse(jsonText) as Record<string, Entry>;

    const rows: LeaderboardRow[] = [];
    for (const e of Object.values(table)) {
      if (!e.Model || typeof e.EM_ALL !== 'number' || !Number.isFinite(e.EM_ALL)) continue;
      // Verify this is real MMDocBench data (not a MathVista placeholder)
      const name = e.Model.replace(/\s*[🥇🥈🥉]+\s*$/u, '').trim();
      const metrics: Record<string, number> = {};
      if (typeof e.EM_VP === 'number') metrics.emVp = e.EM_VP;
      if (typeof e.EM_VR === 'number') metrics.emVr = e.EM_VR;
      if (typeof e.F1_ALL === 'number') metrics.f1All = e.F1_ALL;
      if (typeof e.ANLS_ALL === 'number') metrics.anlsAll = e.ANLS_ALL;
      if (typeof e.IOU_ALL === 'number') metrics.iouAll = e.IOU_ALL;
      if (typeof e.IOU05_ALL === 'number') metrics.iou05All = e.IOU05_ALL;

      rows.push({
        model: guardFrontierSnapshot(name),
        score: e.EM_ALL,
        date: e.Date && /^\d{4}-\d{2}-\d{2}$/.test(e.Date) ? e.Date : undefined,
        open: e.Type ? /open/i.test(e.Type) : undefined,
        link: e.Source && /^https?:\/\//.test(e.Source) ? e.Source : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 15, 'MMDocBench');
  },
};

export default board;
