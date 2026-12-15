import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/pb2-grad-ax-tables.ts';

const ARXIV = '2403.06534';

// Canonical detector names. Standard ImageNet-pretrained (INP) rows credit the base
// detection framework; MSFA rows append "+ MSFA" so custom DOTA/WST pretraining is
// kept as its own entry rather than credited to the base catalog model.
const FRAMEWORK_MAP: Record<string, string> = {
  'Faster RCNN': 'Faster R-CNN',
  'Cascade RCNN': 'Cascade R-CNN',
  'Grid RCNN': 'Grid R-CNN',
  RetinaNet: 'RetinaNet',
  GFL: 'GFL',
  FCOS: 'FCOS',
  DETR: 'DETR',
  'Deformable DETR': 'Deformable DETR',
  'Sparse RCNN': 'Sparse R-CNN',
  'Dab-DETR': 'DAB-DETR',
};

export default {
  benchmark: 'sardet-100k',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SARDet-100K (arXiv:${ARXIV}, Table S8), licensed under CC BY-NC-SA 4.0.`,
  headline: 'COCO-style mean average precision (mAP, %) across ten object detection frameworks on the SARDet-100K test set from Table S8 (standard ImageNet-pretrained ResNet-50 baselines and MSFA variants), with AP50, AP75, and scale-specific AP splits in parts.',
  parts: {
    ap50: { name: 'AP50', group: 'IoU Threshold' },
    ap75: { name: 'AP75', group: 'IoU Threshold' },
    apSmall: { name: 'AP Small', group: 'Object Scale' },
    apMedium: { name: 'AP Medium', group: 'Object Scale' },
    apLarge: { name: 'AP Large', group: 'Object Scale' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const ts8 = parseLtxTables(html).find(
      (t) => /Table S8:/i.test(t.caption) && /different detection frameworks/i.test(t.caption),
    );
    if (!ts8) throw new Error('sardet-100k: Table S8 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of ts8.rows.slice(2)) {
      const rawFw = (r[1] ?? '').trim();
      const pretrain = (r[2] ?? '').trim();
      if (!rawFw || !/^(?:INP|MSFA)$/i.test(pretrain)) continue;

      const mapVal = firstNum(r[3]);
      if (mapVal === undefined) continue;

      const base = FRAMEWORK_MAP[rawFw] ?? rawFw;
      const isMsfa = /^MSFA$/i.test(pretrain);
      const model = isMsfa ? `${base} + MSFA` : base;

      const metrics: Record<string, number> = {};
      const ap50 = firstNum(r[4]);
      const ap75 = firstNum(r[5]);
      const apS = firstNum(r[6]);
      const apM = firstNum(r[7]);
      const apL = firstNum(r[8]);
      if (ap50 !== undefined) metrics.ap50 = round(ap50, 2);
      if (ap75 !== undefined) metrics.ap75 = round(ap75, 2);
      if (apS !== undefined) metrics.apSmall = round(apS, 2);
      if (apM !== undefined) metrics.apMedium = round(apM, 2);
      if (apL !== undefined) metrics.apLarge = round(apL, 2);

      rows.push({
        model,
        setting: isMsfa ? 'MSFA, ResNet-50' : 'ImageNet pretrain, ResNet-50',
        score: round(mapVal, 2),
        metrics,
      });
    }

    if (rows.length !== 20) throw new Error(`sardet-100k: expected 20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
