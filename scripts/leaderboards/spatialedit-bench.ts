import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'nano-banana': 'Gemini 2.5 Flash Image',
  seedream4: 'Seedream 4.0',
  qwenimageedit: 'Qwen-Image-Edit',
  'spatialedit-pt (baseline)': 'SpatialEdit-PT',
};

const board: Leaderboard = {
  benchmark: 'spatialedit-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.04911',
  feed: 'https://arxiv.org/html/2604.04911',
  terms: 'Table 2 from the SpatialEdit paper (arXiv:2604.04911, CC BY 4.0).',
  headline: 'Overall Object spatial editing score (scaled to %) combining object translation/scaling and rotation fidelity for image spatial editing models.',
  parts: {
    objectMoving: 'Object Moving',
    objectRotation: 'Object Rotation',
  },
  stats: {
    cameraError: { name: 'Camera Overall Error', unit: 'score', better: 'lower' },
    cameraViewpointError: { name: 'Camera Viewpoint Error', unit: 'score', better: 'lower' },
    cameraFramingError: { name: 'Camera Framing Error', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.04911');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /SpatialEdit-Bench/i.test(x.caption));
    if (!t) throw new Error('SpatialEdit-Bench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(3)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-Source Image Model$/i.test(heading)) open = true;
        else if (/^Closed-Source Image Model$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      const rawName = r[0]?.trim() ?? '';
      if (!rawName || /^(?:World Model|Closed-Source|Open-Source)/i.test(rawName) || isRefRow(rawName)) continue;
      const moving = firstNum(r[1]);
      const rotation = firstNum(r[2]);
      const viewpoint = firstNum(r[3]);
      const framing = firstNum(r[4]);
      const objOverall = firstNum(r[5]);
      const camOverall = firstNum(r[6]);
      if (objOverall === undefined) continue;
      const model = MODEL_MAP[rawName.toLowerCase()] ?? rawName;
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model,
        score: round(objOverall * 100, 1),
        metrics: {
          ...(moving !== undefined ? { objectMoving: round(moving * 100, 1) } : {}),
          ...(rotation !== undefined ? { objectRotation: round(rotation * 100, 1) } : {}),
          ...(camOverall !== undefined ? { cameraError: camOverall } : {}),
          ...(viewpoint !== undefined ? { cameraViewpointError: viewpoint } : {}),
          ...(framing !== undefined ? { cameraFramingError: framing } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
