import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
} from '../lib/boards/pb2-ax9-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2606.27876';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

export default {
  benchmark: 'spatialuav',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SpatialUAV (arXiv:2606.27876, Table III), arXiv perpetual non-exclusive license.',
  parts: {
    rr: { name: 'Region Recognition (RR)', group: 'Single Image', unit: '%', better: 'higher' },
    ad: { name: 'Anomaly Detection (AD)', group: 'Single Image', unit: '%', better: 'higher' },
    dr: { name: 'Direction Recognition (DR)', group: 'Single Image', unit: '%', better: 'higher' },
    dc: { name: 'Distance Comparison (DC)', group: 'Single Image', unit: '%', better: 'higher' },
    cr_single: { name: 'Collaboration Recognition Single (CR)', group: 'Single Image', unit: '%', better: 'higher' },
    a2a_sa: { name: 'Aerial-Aerial Shared Association (SA)', group: 'Multiple Image', unit: '%', better: 'higher' },
    a2a_om: { name: 'Aerial-Aerial Object Matching (OM)', group: 'Multiple Image', unit: '%', better: 'higher' },
    a2a_ct: { name: 'Aerial-Aerial Camera Transformation (CT)', group: 'Multiple Image', unit: '%', better: 'higher' },
    a2a_or: { name: 'Aerial-Aerial Occlusion Removal (OR)', group: 'Multiple Image', unit: '%', better: 'higher' },
    a2g_sa: { name: 'Aerial-Ground Shared Association (SA)', group: 'Multiple Image', unit: '%', better: 'higher' },
    a2g_cr: { name: 'Aerial-Ground Collaboration Recognition (CR)', group: 'Multiple Image', unit: '%', better: 'higher' },
    vt: { name: 'View Translation (VT)', group: 'Motion', unit: '%', better: 'higher' },
    pp: { name: 'Path Planning (PP)', group: 'Motion', unit: '%', better: 'higher' },
    gm: { name: 'Global Motion (GM)', group: 'Motion', unit: '%', better: 'higher' },
  },
  headline:
    'Overall average accuracy (%) across all 14 SpatialUAV tasks from Table III of arXiv:2606.27876. Higher is better. Full-benchmark runs (ranked 1 to 18) are included while 20%-subset runs (*), Human Level, and Random Choice baselines are excluded. Unspecified Gemini-3.1-Flash and Qwen2.5-7B variants remain unlinked.',
  aliases: {
    'GPT-5.4': 'gpt-5-4',
    'Claude-Opus-4-7': 'claude-opus-4-7',
    'Qwen3.5-9B': 'qwen3-5-9b',
    'Qwen3.6-27B': 'qwen3-6-27b',
    'InternVL3.5-8B': 'internvl3-5-8b',
    'InternVL3.5-14B': 'internvl3-5-14b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /TABLE III:\s*Performance of representative models on our SpatialUAV/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5.4'),
    );
    if (!tbl) throw new Error('spatialuav: Table III not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of tbl.rows) {
      const groupLabel = r[0]?.trim();
      if (groupLabel === 'Open-source Models') { open = true; continue; }
      if (groupLabel === 'Closed-source Models') { open = false; continue; }
      if (groupLabel === 'Spatial-Specific Models') { open = undefined; continue; }
      const model = (r[0] ?? '').trim();
      const rankCell = (r[1] ?? '').trim();
      if (
        !model ||
        /^(Method|Closed-source|Spatial-Specific|Open-source|Human|Random)/i.test(model) ||
        isRefRow(model)
      ) {
        continue;
      }
      // Full-benchmark runs have numeric ranks 1..18; 20%-subset rows have '-'
      if (!/^\d+$/.test(rankCell)) continue;
      const nums = r.slice(2).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 15) continue;
      const [avg, rr, ad, dr, dc, crS, a2aSa, a2aOm, a2aCt, a2aOr, a2gSa, a2gCr, vt, pp, gm] = nums;
      const safeModel =
        model === 'Qwen2.5-7B'
          ? 'Qwen2.5-7B (SpatialUAV unspecified)'
          : model === 'Gemini-3.1-Flash'
            ? 'Gemini-3.1-Flash (unspecified)'
            : model;
      rows.push({
        model: safeModel,
        ...(open !== undefined ? { open } : {}),
        score: avg,
        metrics: {
          rr,
          ad,
          dr,
          dc,
          cr_single: crS,
          a2a_sa: a2aSa,
          a2a_om: a2aOm,
          a2a_ct: a2aCt,
          a2a_or: a2aOr,
          a2g_sa: a2gSa,
          a2g_cr: a2gCr,
          vt,
          pp,
          gm,
        },
      });
    }
    if (rows.length !== 18) throw new Error(`spatialuav: expected 18 full-set rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
