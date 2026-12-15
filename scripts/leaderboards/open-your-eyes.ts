import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'open-your-eyes',
  static: 'paper',
  url: 'https://eccv.ecva.net/virtual/2026/poster/5888',
  feed: 'https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/13833.pdf',
  terms: 'Table 2 from the Open Your Eyes paper in ECCV 2026.',
  headline: 'Visual prompt-injection detection accuracy (VL mode, %) on technically-framed visual attacks (n=2,000, Table 2), with ground-truth text control accuracy (LM mode) in stats.',
  stats: {
    lmControlAcc: { name: 'Ground-Truth Text Control Accuracy (LM)', unit: '%' },
    recall: { name: 'VL Attack Recall', unit: '%' },
    f1: { name: 'VL F1 Score', unit: '%' },
    specificity: { name: 'VL Benign Specificity', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 2:\s*Detection results for technically-framed attacks/, /the model receives the visual artifact/, 5000);
    const byModel = new Map<string, { vl?: number; recall?: number; f1?: number; spec?: number; lm?: number }>();
    let currentModel = '';
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.*?)\s+(LM|VL)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const cand = cleanCell(m[1]);
      if (cand && !isRefRow(cand)) currentModel = cand;
      if (!currentModel) continue;
      const model = guardSnapshot(currentModel);
      if (!byModel.has(model)) byModel.set(model, {});
      const e = byModel.get(model)!;
      if (m[2] === 'VL') {
        e.vl = Number(m[3]);
        e.recall = Number(m[4]);
        e.f1 = Number(m[5]);
        e.spec = Number(m[6]);
      } else {
        e.lm = Number(m[3]);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, e] of byModel) {
      if (e.vl === undefined) continue;
      rows.push({
        model,
        score: e.vl,
        metrics: {
          ...(e.lm !== undefined ? { lmControlAcc: e.lm } : {}),
          ...(e.recall !== undefined ? { recall: e.recall } : {}),
          ...(e.f1 !== undefined ? { f1: e.f1 } : {}),
          ...(e.spec !== undefined ? { specificity: e.spec } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
