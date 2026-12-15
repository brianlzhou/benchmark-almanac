import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'cot-hrc',
  static: 'paper',
  url: 'https://eccv.ecva.net/virtual/2026/poster/5794',
  feed: 'https://media.eventhosts.cc/Conferences/ECCV2026/pdfs/13081.pdf',
  terms: 'Table 2 from the CoT-HRC paper in ECCV 2026.',
  headline: 'Zero-shot macro-intent anticipation accuracy (%) from the Egocentric robot viewpoint (Table 2), with Third-person, Dual-view Oracle, CRA, and SCAR in stats.',
  stats: {
    cra: { name: 'Egocentric Conditional Reasoning Accuracy (CRA)', unit: '%' },
    scar: { name: 'Egocentric Reasoning Consistency (SCAR)', unit: '%' },
    thirdPersonIntent: { name: 'Third-person Viewpoint Intent Accuracy', unit: '%' },
    dualViewOracleIntent: { name: 'Dual-view Oracle Upper Bound Intent Accuracy', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Viewpoint\s+Model\s+Area\s+Status\s+Obj\s+Furn/, /demonstrate that although/, 6000);
    const byModel = new Map<string, { ego?: number; cra?: number; scar?: number; third?: number; dual?: number }>();
    let viewIdx = 0;
    let countInView = 0;
    for (const rawLine of sec.split(/\r?\n/)) {
      const line = rawLine.replace(/[()]/g, '');
      const m = line.match(
        /^\s*(?:(?:Ego|Third|Dual)\s+)?([A-Za-z][A-Za-z0-9._-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/,
      );
      if (!m) continue;
      const name = cleanCell(m[1]);
      if (!name || isRefRow(name)) continue;
      const model = guardSnapshot(name);
      if (!byModel.has(model)) byModel.set(model, {});
      const entry = byModel.get(model)!;
      if (viewIdx === 0) {
        entry.ego = Number(m[7]);
        entry.cra = Number(m[8]);
        entry.scar = Number(m[9]);
      } else if (viewIdx === 1) {
        entry.third = Number(m[7]);
      } else if (viewIdx === 2) {
        entry.dual = Number(m[7]);
      }
      countInView++;
      if (countInView === 6) {
        countInView = 0;
        viewIdx++;
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const [model, e] of byModel) {
      if (e.ego === undefined) continue;
      rows.push({
        model,
        score: e.ego,
        metrics: {
          ...(e.cra !== undefined ? { cra: e.cra } : {}),
          ...(e.scar !== undefined ? { scar: e.scar } : {}),
          ...(e.third !== undefined ? { thirdPersonIntent: e.third } : {}),
          ...(e.dual !== undefined ? { dualViewOracleIntent: e.dual } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
