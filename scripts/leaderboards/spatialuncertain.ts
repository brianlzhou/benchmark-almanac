import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.30557';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini-3(?:\.0)?-Flash$/i.test(s)) return 'Gemini-3-Flash';
  return guardSnapshot(s);
}

export default {
  benchmark: 'spatialuncertain',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SpatialUncertain (arXiv:${ARXIV}) HTML Tables 1 and 3 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Unweighted mean (%) of the six higher-is-better occlusion and perspective-ambiguity accuracy columns from Table 1, with all six accuracy parts in parts and conflict abstention, 2D-following rate, and Table 3 abstention precision in stats.',
  aliases: {
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5-VL-32B': 'qwen2-5-vl-32b',
    'InternVL3-8B': 'internvl3-8b',
    'GPT-5-mini': 'gpt-5-mini',
    'GPT-5.4': 'gpt-5-4',
    'Gemini-3-Flash': 'gemini-3-flash',
  },
  parts: {
    occAns: { name: 'Occlusion Answerable', group: 'Occlusion' },
    occUnans: { name: 'Occlusion Unanswerable', group: 'Occlusion' },
    perspAns: { name: 'Perspective Answerable', group: 'Perspective Ambiguity' },
    conflict3dCons: { name: '2D-3D Conflict 3D-Consistent', group: 'Perspective Ambiguity' },
    viewSel: { name: 'View Selection', group: 'Perspective Ambiguity' },
    absViewSel: { name: 'Abstain View Selection', group: 'Perspective Ambiguity' },
  },
  stats: {
    conflictAbstain: { name: '2D-3D Conflict Abstention Rate', unit: '%' },
    conflict2dFoll: { name: '2D-3D Conflict 2D-Following Rate', unit: '%', better: 'lower' },
    occAbsPrec: { name: 'Occlusion Abstention Precision', unit: '%', better: 'higher' },
    perspAbsPrec: { name: 'Perspective Abstention Precision', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /occlusion and perspective ambiguity/i.test(x.caption),
    );
    if (!t1) throw new Error('spatialuncertain: Table 1 not found');

    const t3 = tables.find(
      (x) => /Table 3\b/i.test(x.caption) && /Abstention precision and recall/i.test(x.caption),
    );
    const precMap = new Map<string, { occ?: number; persp?: number }>();
    if (t3) {
      for (const r of t3.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const occP = firstNum(r[1]);
        const perspP = firstNum(r[3]);
        precMap.set(normalizeModel(raw), { occ: occP, persp: perspP });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const v1 = firstNum(r[1]);
      const v2 = firstNum(r[2]);
      const v3 = firstNum(r[3]);
      const v4 = firstNum(r[4]);
      const v7 = firstNum(r[7]);
      const v8 = firstNum(r[8]);
      if (v1 === undefined || v2 === undefined || v3 === undefined || v4 === undefined || v7 === undefined || v8 === undefined) {
        continue;
      }

      const model = normalizeModel(raw);
      const mean = round((v1 + v2 + v3 + v4 + v7 + v8) / 6, 1);
      const metrics: Record<string, number> = {
        occAns: round(v1, 1),
        occUnans: round(v2, 1),
        perspAns: round(v3, 1),
        conflict3dCons: round(v4, 1),
        viewSel: round(v7, 1),
        absViewSel: round(v8, 1),
      };
      const v5 = firstNum(r[5]);
      const v6 = firstNum(r[6]);
      if (v5 !== undefined) metrics.conflictAbstain = round(v5, 1);
      if (v6 !== undefined) metrics.conflict2dFoll = round(v6, 1);

      const prec = precMap.get(model);
      if (prec?.occ !== undefined) metrics.occAbsPrec = round(prec.occ, 1);
      if (prec?.persp !== undefined) metrics.perspAbsPrec = round(prec.persp, 1);

      rows.push({ model, score: mean, metrics });
    }

    if (rows.length < 8) throw new Error(`spatialuncertain: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
