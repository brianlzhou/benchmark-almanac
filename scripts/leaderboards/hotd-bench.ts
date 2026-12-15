import {
  cleanLtxCell,
  fetchArxivHtml,
  parseLtxSpanTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2511.18929';

function parseVcVr(cell: string): { vc: number; vr: number } | undefined {
  const m = cleanLtxCell(cell).match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*%/);
  if (!m) return undefined;
  return { vc: Number(m[1]), vr: Number(m[2]) };
}

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'Qwen2VL-7B') return 'Qwen2-VL-7B-Instruct';
  if (s === 'Qwen2.5VL-72B') return 'Qwen2.5-VL-72B';
  if (s === 'CMAST(ours)') return 'CMAST';
  return s;
}

export default {
  benchmark: 'hotd-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from HOTD-Bench (arXiv:${ARXIV}, Table 1), under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    tsu20: { name: 'TSU vc@20', group: 'TSU Subset', unit: 'score', better: 'higher' },
    tsu40: { name: 'TSU vc@40', group: 'TSU Subset', unit: 'score', better: 'higher' },
    tsu60: { name: 'TSU vc@60', group: 'TSU Subset', unit: 'score', better: 'higher' },
    tsu80: { name: 'TSU vc@80', group: 'TSU Subset', unit: 'score', better: 'higher' },
    cha20: { name: 'CHA vc@20', group: 'CHA Subset', unit: 'score', better: 'higher' },
    cha30: { name: 'CHA vc@30', group: 'CHA Subset', unit: 'score', better: 'higher' },
  },
  stats: {
    vr_avg: {
      name: 'Mean Valid Task Ratio (vr)',
      unit: '%',
      better: 'higher',
      note: 'Average valid task ratio (%) across all six TSU and CHA observation horizons in Table 1.',
    },
  },
  headline:
    'Mean Valid Task Count (vc) evaluated by simulation across all six observation horizons (TSU@20/40/60/80 and CHA@20/30) in Table 1 of the HOTD-Bench paper (arXiv:2511.18929), with per-horizon vc in parts and mean Valid Task Ratio (vr, %) in stats. Higher is better.',
  aliases: {
    'Qwen2-VL-7B-Instruct': 'qwen2-vl-7b-instruct',
    'Qwen2.5-VL-72B': 'qwen2-5-vl-72b',
    'InternVL2-8B': 'internvl2-8b',
    'InternVL2.5-26B': 'internvl2-5-26b',
    'Video-LLaVA-7B': 'video-llava-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxSpanTables(html);
    const t = tables.find(
      (tbl) =>
        /Table 1:/i.test(tbl.caption) &&
        tbl.rows.some((r) => /vc@20/i.test(r.join(' '))),
    );
    if (!t) throw new Error('hotd-bench: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = cleanLtxCell(r[0] ?? '');
      const parsed = r.slice(1, 7).map(parseVcVr);
      if (!raw || parsed.some((p) => !p)) continue;
      const pts = parsed as Array<{ vc: number; vr: number }>;
      rows.push({
        model: mapModel(raw),
        score: round(pts.reduce((a, b) => a + b.vc, 0) / pts.length, 2),
        metrics: {
          tsu20: pts[0].vc,
          tsu40: pts[1].vc,
          tsu60: pts[2].vc,
          tsu80: pts[3].vc,
          cha20: pts[4].vc,
          cha30: pts[5].vc,
          vr_avg: round(pts.reduce((a, b) => a + b.vr, 0) / pts.length, 1),
        },
      });
    }
    if (rows.length !== 8) throw new Error(`hotd-bench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
