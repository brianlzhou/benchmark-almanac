import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.07826';

const PART_KEYS = ['gs', 'bc', 'lc', 'lr', 'la', 'se', 'ce', 'cme'] as const;

export default {
  benchmark: 'openve-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OpenVE-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'OpenVE-Bench overall video editing score (1 to 5 scale, judged by Seed1.6-VL) across eight instruction-guided edit categories from Table 2, with Gemini 2.5 Pro judge overall score, temporal flickering (TF), and CLIP-F in stats.',
  parts: {
    gs: 'Global Style (GS)',
    bc: 'Background Change (BC)',
    lc: 'Local Change (LC)',
    lr: 'Local Remove (LR)',
    la: 'Local Add (LA)',
    se: 'Subtitle Edit (SE)',
    ce: 'Creative Edit (CE)',
    cme: 'Camera Edit (CME)',
  },
  stats: {
    geminiOverall: { name: 'Gemini 2.5 Pro Judge Overall', unit: 'score', better: 'higher' },
    tf: { name: 'Temporal Flickering (TF)', unit: 'score', better: 'higher' },
    clipF: { name: 'CLIP-F Consistency', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /OpenVE-Bench with Seed1\.6-VL/i.test(x.caption));
    if (!t) throw new Error('openve-bench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const ov = firstNum(r[3]);
      if (ov === undefined) continue;
      const model = /^Runway$/i.test(raw) ? 'Runway Gen-4 Aleph' : guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[4 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 2);
      }
      const gem = firstNum(r[12]); if (gem !== undefined) metrics.geminiOverall = round(gem, 2);
      const tf = firstNum(r[13]); if (tf !== undefined) metrics.tf = round(tf, 4);
      const clipF = firstNum(r[14]); if (clipF !== undefined) metrics.clipF = round(clipF, 4);
      rows.push({
        model,
        score: round(ov, 2),
        metrics,
      });
    }
    if (rows.length !== 11) throw new Error(`openve-bench: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
